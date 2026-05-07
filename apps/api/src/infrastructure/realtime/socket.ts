import type { Server as HttpServer } from "node:http";
import { Server } from "socket.io";
import { env } from "../../config/env.js";
import { redis } from "../queue/connection.js";

let io: Server | undefined;
const realtimeChannel = "omnimind.realtime";

export function initRealtime(server: HttpServer) {
  io = new Server(server, {
    cors: {
      origin: env.WEB_ORIGIN,
      credentials: true
    },
    path: "/ws"
  });

  io.of("/omnimind").on("connection", (socket) => {
    socket.on("workflow.join", ({ workflowId }: { workflowId: string }) => {
      socket.join(`workflow:${workflowId}`);
    });
  });

  const subscriber = redis.duplicate();
  subscriber.subscribe(realtimeChannel).catch(() => undefined);
  subscriber.on("message", (_channel, raw) => {
    const message = JSON.parse(raw) as { workflowId: string; event: string; payload: unknown };
    io?.of("/omnimind").to(`workflow:${message.workflowId}`).emit(message.event, message.payload);
  });

  return io;
}

export function emitWorkflow(workflowId: string, event: string, payload: unknown) {
  io?.of("/omnimind").to(`workflow:${workflowId}`).emit(event, payload);
}

export async function publishWorkflow(workflowId: string, event: string, payload: unknown) {
  await redis.publish(realtimeChannel, JSON.stringify({ workflowId, event, payload }));
}
