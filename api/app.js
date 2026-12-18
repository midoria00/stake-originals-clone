// Account API (/api/app/*, routed here by vercel.json). See server/account/app.js.
import { app } from '../server/account/runtime.js'
const handle = (request) => app.handle(request)

export { handle as GET, handle as POST, handle as PATCH }
