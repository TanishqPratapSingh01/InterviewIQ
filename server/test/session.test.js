import test from 'node:test'
import assert from 'node:assert/strict'
import jwt from 'jsonwebtoken'
import genToken from '../config/token.js'
import isAuth from '../middlewares/isAuth.js'
import { googleAuth } from '../controllers/auth.controller.js'
import { getInterviewReport, submitAnswer, finishInterview } from '../controllers/interview.controller.js'
import Interview from '../models/interview.model.js'
import { createOrder, verifyPayment } from '../controllers/payment.controller.js'
import Payment from '../models/payment.model.js'
import User from '../models/user.model.js'

function response() {
    return {
        status(code) { this.code = code; return this },
        json(data) { this.data = data; return this },
        sendStatus(code) { this.code = code }
    }
}

test('identity fields alone do not create a session', async () => {
    const res = response()
    await googleAuth({body:{name:'Sample',email:'candidate@example.com'}},res)
    assert.equal(res.code,401)
})

test('new sessions work and legacy sessions require sign-in', () => {
    process.env.JWT_SECRET = 'isolated test key'
    const req = {cookies:{token:genToken('candidate')}}
    isAuth(req,response(),()=>{})
    assert.equal(req.userId,'candidate')
    const res = response()
    isAuth({cookies:{token:jwt.sign({userId:'candidate'},process.env.JWT_SECRET)}},res,assert.fail)
    assert.equal(res.code,401)
})

test('all single-interview operations scope the lookup to the current user', async t => {
    const lookup = t.mock.method(Interview,'findOne',async()=>null)
    for (const handler of [getInterviewReport,submitAnswer,finishInterview]) {
        const res = response()
        await handler({params:{id:'session'}, body:{interviewId:'session'}, userId:'owner'},res)
        assert.deepEqual(lookup.mock.calls.at(-1).arguments[0],{_id:'session',userId:'owner'})
        assert.ok([400,404].includes(res.code))
    }
})

test('unknown plans are rejected before checkout', async () => {
    const res = response()
    await createOrder({body:{planId:'unknown',amount:5,credits:100}},res)
    assert.equal(res.code,400)
})

test('mock orders cannot be confirmed in production', async () => {
    process.env.NODE_ENV = 'production'
    const res = response()
    await verifyPayment({body:{razorpay_order_id:'order_mock_sample'}},res)
    assert.equal(res.code,400)
})

test('a second confirmation of a paid order skips credit changes', async t => {
    const id = 'order_sample'
    const payment = 'payment_sample'
    const crypto = await import('node:crypto')
    process.env.RAZORPAY_KEY_SECRET = 'test key'
    const signature = crypto.createHmac('sha256',process.env.RAZORPAY_KEY_SECRET).update(id+'|'+payment).digest('hex')
    const lookup = t.mock.method(Payment,'findOne',async()=>({status:'paid'}))
    const update = t.mock.method(User,'updateOne',async()=>{})
    t.mock.method(User,'findById',async()=>({credits:150}))
    const res = response()
    await verifyPayment({userId:'owner',body:{razorpay_order_id:id,razorpay_payment_id:payment,razorpay_signature:signature}},res)
    assert.deepEqual(lookup.mock.calls[0].arguments[0], {razorpayOrderId:id,userId:'owner'})
    assert.equal(update.mock.callCount(),0)
    assert.equal(res.data.user.credits,150)
})

test('the deployed API accepts the production site and normalizes configured origins', async () => {
    const {clientOrigins} = await import('../config/origins.js')
    const origins = clientOrigins('https://preview.example.com/', 'interviewiq-r2hv.onrender.com')
    assert.ok(origins.has('https://preview.example.com'))
    assert.ok(origins.has('https://interview-iq-brown-sigma.vercel.app'))
    assert.ok(!origins.has('https://unrelated.vercel.app'))
    assert.equal(clientOrigins(undefined,undefined).size,1)
})
