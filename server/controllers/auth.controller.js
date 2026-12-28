import { initializeApp } from "firebase-admin/app"
import { getAuth } from "firebase-admin/auth"
import genToken from "../config/token.js"
import User from "../models/user.model.js"

const firebase = initializeApp({ projectId: "interviewiq-a71b8" })

export const googleAuth = async (req, res) => {
    let identity
    try {
        identity = await getAuth(firebase).verifyIdToken(req.body?.idToken)
    } catch {
        return res.status(401).json({ message: "Google sign-in could not be verified. Please try again." })
    }
    if (!identity.email_verified || !identity.email || identity.firebase?.sign_in_provider !== "google.com") {
        return res.status(401).json({ message: "Sign in with a verified Google account." })
    }
    try {
        const email = identity.email
        const name = identity.name || email.split("@")[0]
        const user = await User.findOneAndUpdate({email}, {$setOnInsert:{email,name}},
            {upsert:true, new:true, setDefaultsOnInsert:true})
        const token = await genToken(user._id)
        const secure = process.env.CLIENT_URL?.startsWith("https://") || process.env.NODE_ENV === "production"
        res.cookie("token", token, {
            httpOnly:true, secure, sameSite:secure ? "none" : "lax",
            maxAge:7 * 24 * 60 * 60 * 1000
        })
        return res.json(user)
    } catch {
        return res.status(500).json({message:"Could not start a session. Please retry."})
    }
}

export const logOut = (req,res) => {
    res.clearCookie("token")
    return res.json({message:"Signed out"})
}
