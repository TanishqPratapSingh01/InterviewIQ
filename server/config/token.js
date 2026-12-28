import jwt from "jsonwebtoken"

export default function genToken(userId) {
    return jwt.sign({userId, version: 2}, process.env.JWT_SECRET, {expiresIn:"7d"})
}
