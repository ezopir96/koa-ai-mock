import WebSocket from 'ws';
import { IncomingMessage } from 'http';
import config from '../config';
import { _text } from '../data/mock';

// 定义会话状态接口
interface Session {
    ws: WebSocket;
    isActive: boolean;
    messageInterval?: NodeJS.Timeout;
}

// 存储所有WebSocket连接
const connections = new Map<string, Session>();

/**
 * 处理WebSocket连接
 */
export const handleWebSocketConnection = (ws: WebSocket, req: IncomingMessage) => {
    // 从URL中提取uid
    const urlParts = req.url?.split('/') || [];
    const uid = urlParts[urlParts.length - 1];

    if (!uid) {
        ws.close(1008, 'Missing UID in URL');
        return;
    }

    // 存储连接
    connections.set(uid, {
        ws,
        isActive: false
    });

    console.log(`WebSocket client connected: ${uid}`);

    // 处理消息
    ws.on('message', (data) => {
        console.log(`Received from ${uid}: ${data.toString()}`);
    });

    // 处理关闭
    ws.on('close', () => {
        console.log(`WebSocket client disconnected: ${uid}`);
        const session = connections.get(uid);
        if (session?.messageInterval) {
            clearInterval(session.messageInterval);
        }
        connections.delete(uid);
    });

    // 处理错误
    ws.on('error', (error) => {
        console.error(`WebSocket error for ${uid}:`, error);
    });
};

/**
 * 生成AI回复并发送
 */
export const generateAIResponse = (uid: string, message: string): boolean => {
    const session = connections.get(uid);

    if (!session || !session.ws) {
        console.error(`No active connection for uid: ${uid}`);
        return false;
    }

    // 设置会话为活跃状态
    session.isActive = true;

    // 模拟AI回复内容
    const responses: Record<string, string[]> = {
        'hello': [
            'Hello! How can I assist you today?',
            'I\'m here to help with any questions you may have.',
            'Feel free to ask me anything!'
        ],
        'how are you': [
            'I\'m just a program, but thanks for asking!',
            'I don\'t have feelings, but I\'m here to help you.',
            'Do you have any questions I can answer?'
        ],
        'default': _text
    };

    // 选择回复内容
    const lowerMessage = message.toLowerCase();
    const responseLines = responses[lowerMessage as keyof typeof responses] || responses.default;
    let lineIndex = 0;

    // 清除可能存在的旧定时器
    if (session.messageInterval) {
        clearInterval(session.messageInterval);
    }

    // 创建新定时器发送消息
    const sendNextLine = () => {
        // 检查会话是否已被终止
        const currentSession = connections.get(uid);
        if (!currentSession || !currentSession.isActive) {
            clearInterval(session.messageInterval);
            return;
        }

        if (lineIndex < responseLines.length) {
            const isLast = lineIndex === responseLines.length - 1;

            // 发送当前行
            session.ws.send(responseLines[lineIndex]);

            lineIndex++;

            // 如果是最后一行，清理会话状态
            if (isLast) {
                session.ws.send('[ZeBOT-aiChat-END]');
                currentSession.isActive = false;
                if (session.messageInterval) {
                    clearInterval(session.messageInterval);
                    session.messageInterval = undefined;
                }
            }
        }
    };

    // 立即发送第一行
    sendNextLine();

    // 设置定时器发送后续行
    if (responseLines.length > 1) {
        session.messageInterval = setInterval(() => {
            sendNextLine();
        }, getRandomDelay());
    }

    return true;
};

/**
 * 终止聊天会话
 */
export const stopChat = (uid: string): boolean => {
    const session = connections.get(uid);

    if (!session || !session.isActive) {
        return false;
    }

    // 标记会话为非活跃
    session.isActive = false;

    // 清除定时器
    if (session.messageInterval) {
        clearInterval(session.messageInterval);
        session.messageInterval = undefined;
    }

    // 通知客户端聊天已终止
    session.ws.send(JSON.stringify({
        content: 'Chat has been stopped.',
        isLast: true,
        isStopped: true,
        timestamp: new Date().toISOString()
    }));

    return true;
};

/**
 * 检查会话是否活跃
 */
export const isSessionActive = (uid: string): boolean => {
    const session = connections.get(uid);
    return !!session?.isActive;
};

/**
 * 生成随机延迟
 */
const getRandomDelay = (): number => {
    const [min, max] = config.chat.messageDelayRange;
    return Math.floor(Math.random() * (max - min + 1)) + min;
};
