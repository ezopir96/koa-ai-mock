export interface Config {
    port: number;
    cors: {
        allowedOrigins: string[];
        allowMethods: string[];
        allowHeaders: string[];
        credentials: boolean;
    };
    chat: {
        messageDelayRange: [number, number];
    };
}

const config: Config = {
    port: parseInt(process.env.PORT || '5050', 10),

    cors: {
        allowedOrigins: [
            'http://localhost:3000',
            'http://127.0.0.1:3000',
            // 可添加其他允许的前端域名
        ],
        allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
        allowHeaders: ['Content-Type', 'Authorization', 'Accept'],
        credentials: true
    },

    chat: {
        messageDelayRange: [500, 1000] // 消息发送延迟范围(毫秒)
    }
};

export default config;
