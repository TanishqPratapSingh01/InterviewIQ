import Payment from "../models/payment.model.js";
import User from "../models/user.model.js";
import razorpay from "../services/razorpay.service.js";
import crypto from "crypto"

const mockEnabled = () => process.env.ENABLE_MOCK_PAYMENTS === "true" &&
    process.env.NODE_ENV === "development" && !razorpay

export const createOrder = async (req,res) => {
    try {
        const {planId} = req.body;
        const [amount, credits] = planId === "basic" ? [100, 150] : planId === "pro" ? [500, 650] : [];
        if (!amount || !credits) {
            return res.status(400).json({ message: "Invalid plan data" });
        }

        const hasRealRazorpay = process.env.RAZORPAY_KEY_ID && 
            !process.env.RAZORPAY_KEY_ID.includes("add your") &&
            process.env.RAZORPAY_KEY_SECRET &&
            !process.env.RAZORPAY_KEY_SECRET.includes("add your");

        let order;
        if (hasRealRazorpay) {
            const options = {
                amount: amount * 100, // convert to paise
                currency: "INR",
                receipt: `receipt_${Date.now()}`,
            };
            order = await razorpay.orders.create(options);
        } else if (mockEnabled()) {
            order = {
                id: `order_mock_${crypto.randomUUID()}`,
                amount: amount * 100,
                currency: "INR",
                isMock: true,
            };
        } else {
            return res.status(503).json({message:"Checkout unavailable"})
        }

        await Payment.create({
            userId: req.userId,
            planId,
            amount,
            credits,
            razorpayOrderId: order.id,
            status: "created",
        });

        return res.json(order);
    } catch (error) {
         return res.status(500).json({message:"Could not create order"})
    }
}


export const verifyPayment = async (req,res) => {
    try {
        const {
            razorpay_order_id,
            razorpay_payment_id,
            razorpay_signature
        } = req.body;

        const isMockOrder = razorpay_order_id?.startsWith("order_mock_");

        if (isMockOrder && !mockEnabled()) return res.sendStatus(400)
        if (!isMockOrder) {
            const body = razorpay_order_id + "|" + razorpay_payment_id;
            const expectedSignature = crypto
                .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
                .update(body)
                .digest("hex");

            if (expectedSignature !== razorpay_signature) {
                return res.status(400).json({ message: "Invalid payment signature" });
            }
        }

        const order = {razorpayOrderId: razorpay_order_id, userId: req.userId}
        const payment = await Payment.findOne(order)
        if (!payment || !["created", "paid"].includes(payment.status)) {
            return res.status(404).json({message:"Payment not found"})
        }

        // Record the order and increment together so a retry after a failed status write is safe.
        if (payment.status === "created") {
            await User.updateOne(
                {_id: req.userId, creditedOrders: {$ne: razorpay_order_id}},
                {$inc: {credits: payment.credits}, $addToSet: {creditedOrders: razorpay_order_id}}
            )
            await Payment.updateOne({...order, status:"created"},
                {$set:{status:"paid",razorpayPaymentId:razorpay_payment_id}})
        }
        const updatedUser = await User.findById(req.userId)

        res.json({
      success: true,
      message: "Payment verified and credits added",
      user: updatedUser,
    });

    } catch (error) {
         return res.status(500).json({message:"Could not confirm payment"})
    }
}