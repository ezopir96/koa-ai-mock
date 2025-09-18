import Router from '@koa/router';
import { Context } from 'koa';
import { generateAIResponse, stopChat, isSessionActive } from '../websocket';

// 创建路由实例
const router = new Router({
    prefix: '/api'
});

/**
 * 聊天请求接口
 * POST /api/chat
 */
router.post('/chat', async (ctx: Context) => {
    const { question, sessionId: uid } = ctx.request.body as any;

    // 验证请求参数
    if (!uid || !question) {
        ctx.status = 400;
        ctx.body = {
            success: false,
            error: 'Missing required parameters (sessionId or message)'
        };
        return;
    }

    // 检查会话是否活跃
    if (isSessionActive(uid)) {
        ctx.status = 409;
        ctx.body = {
            success: false,
            error: 'A chat session is already active'
        };
        return;
    }

    try {
        // 生成AI回复
        const started = generateAIResponse(uid, question);

        if (started) {
            ctx.body = {
                success: true,
                message: 'Chat started successfully'
            };
        } else {
            ctx.status = 404;
            ctx.body = {
                success: false,
                error: 'No active WebSocket connection found'
            };
        }
    } catch (error) {
        console.error('Chat error:', error);
        ctx.status = 500;
        ctx.body = {
            success: false,
            error: 'Failed to start chat'
        };
    }
});

/**
 * 终止聊天接口
 * POST /api/llm/stopChat
 */
router.post('/llm/stopChat', async (ctx: Context) => {
    const { sessionId: uid } = ctx.request.body as any;

    if (!uid) {
        ctx.status = 400;
        ctx.body = {
            success: false,
            error: 'Missing sessionId parameter'
        };
        return;
    }

    try {
        const stopped = stopChat(uid);

        if (stopped) {
            ctx.body = {
                success: true,
                message: 'Chat stopped successfully'
            };
        } else {
            ctx.status = 404;
            ctx.body = {
                success: false,
                error: 'No active chat session found'
            };
        }
    } catch (error) {
        console.error('Stop chat error:', error);
        ctx.status = 500;
        ctx.body = {
            success: false,
            error: 'Failed to stop chat'
        };
    }
});

export default router;
