import jwt from "jsonwebtoken"

export default function isAuth(req, res, next) {
    try {
        const session = jwt.verify(req.cookies.token, process.env.JWT_SECRET)
        if (!session.userId || session.version !== 2) throw new Error("Invalid session")
        req.userId = session.userId
    } catch {
        return res.status(401).json({message:"Please sign in again."})
    }
    return next()
}
