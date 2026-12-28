// The public site proxies /api through Vercel, keeping cookies on the app origin.
const production = window.location.hostname === 'interview-iq-brown-sigma.vercel.app'
export const ServerUrl = production ? '' : (import.meta.env.VITE_SERVER_URL || (import.meta.env.DEV ? 'http://localhost:5000' : ''))
