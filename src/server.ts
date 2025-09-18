import Koa from 'koa';
import cors from '@koa/cors';
import bodyParser from 'koa-bodyparser';
import websockify from 'koa-websocket';
import config from './config';
import chatRouter from './routes/chat.routes';
import { handleWebSocketConnection } from './websocket';

// 创建Koa应用并添加WebSocket支持
const app = websockify(new Koa());

// 配置跨域
app.use(cors({
  origin: (ctx) => {
    const origin = ctx.headers.origin || '';
    if (config.cors.allowedOrigins.includes(origin)) {
      return origin;
    }
    // 开发环境允许所有来源
    return process.env.NODE_ENV === 'development' ? '*' : '';
  },
  allowMethods: config.cors.allowMethods,
  allowHeaders: config.cors.allowHeaders,
  credentials: config.cors.credentials
}));

// 解析请求体
app.use(bodyParser());

// 注册路由
app.use(chatRouter.routes());
app.use(chatRouter.allowedMethods());

// 配置WebSocket路由
app.ws.use(async (ctx, next) => {
  // 仅处理AI聊天相关的WebSocket连接
  if (ctx.path?.startsWith('/api/websocket/aiChat/')) {
    handleWebSocketConnection(ctx.websocket, ctx.req);
  }
  await next();
});

// 启动服务器
app.listen(config.port, () => {
  console.log(`Server running on port ${config.port}`);
  console.log(`WebSocket available at ws://localhost:${config.port}/api/websocket/aiChat/:uid`);
});

// 处理未捕获的异常
process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

export default app;
