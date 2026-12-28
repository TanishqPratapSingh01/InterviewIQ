export function clientOrigins(configured, renderHost) {
    const origins = new Set()
    if (configured) origins.add(new URL(configured).origin)
    if (renderHost === "interviewiq-r2hv.onrender.com") {
        origins.add("https://interview-iq-brown-sigma.vercel.app")
    }
    if (!origins.size) origins.add("http://localhost:5173")
    return origins
}
