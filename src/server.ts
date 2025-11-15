import { app } from "./http/app";
import { env } from "./env";

const server = app.listen(env.PORT);
const boundPort = server.server?.port ?? env.PORT;

console.log(`🚿 Watering API listening on http://localhost:${String(boundPort)}`);
