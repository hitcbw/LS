/**
 * 前端日志收集服务
 * 用于捕获浏览器console输出并发送到后端保存
 */

interface LogEntry {
  timestamp: string;
  level: 'log' | 'info' | 'warn' | 'error' | 'debug';
  message: string;
  data?: any;
  source: 'FRONTEND';
}

class BrowserLogCollector {
  private static isInitialized = false;
  private static logQueue: LogEntry[] = [];
  private static readonly BATCH_SIZE = 10; // 批量发送日志的数量
  private static readonly MAX_QUEUE_SIZE = 100; // 最大队列大小

  /**
   * 初始化日志收集
   */
  static initialize(): void {
    if (BrowserLogCollector.isInitialized) {
      return;
    }

    // 保存原始的console方法
    const originalLog = console.log;
    const originalInfo = console.info;
    const originalWarn = console.warn;
    const originalError = console.error;
    const originalDebug = console.debug;

    // 拦截console.log
    console.log = (...args: any[]) => {
      originalLog.apply(console, args);
      BrowserLogCollector.captureLog('log', args);
    };

    // 拦截console.info
    console.info = (...args: any[]) => {
      originalInfo.apply(console, args);
      BrowserLogCollector.captureLog('info', args);
    };

    // 拦截console.warn
    console.warn = (...args: any[]) => {
      originalWarn.apply(console, args);
      BrowserLogCollector.captureLog('warn', args);
    };

    // 拦截console.error
    console.error = (...args: any[]) => {
      originalError.apply(console, args);
      BrowserLogCollector.captureLog('error', args);
    };

    // 拦截console.debug
    console.debug = (...args: any[]) => {
      originalDebug.apply(console, args);
      BrowserLogCollector.captureLog('debug', args);
    };

    // 处理未捕获的错误
    window.addEventListener('error', (event: ErrorEvent) => {
      BrowserLogCollector.captureLog('error', [
        `Uncaught Error: ${event.message}`,
        {
          filename: event.filename,
          lineno: event.lineno,
          colno: event.colno,
          stack: event.error?.stack,
        },
      ]);
    });

    // 处理未捕获的Promise rejection
    window.addEventListener('unhandledrejection', (event: PromiseRejectionEvent) => {
      BrowserLogCollector.captureLog('error', [
        `Unhandled Promise Rejection: ${event.reason}`,
        { reason: event.reason },
      ]);
    });

    BrowserLogCollector.isInitialized = true;
    console.info(
      '%c[DEBUG] Browser log collector initialized',
      'color: #00ff00; font-weight: bold;'
    );
  }

  /**
   * 捕获日志
   */
  private static captureLog(level: LogEntry['level'], args: any[]): void {
    try {
      // 将参数转换为字符串
      const message = args
        .map((arg) => {
          if (typeof arg === 'object') {
            try {
              return JSON.stringify(arg);
            } catch {
              return String(arg);
            }
          }
          return String(arg);
        })
        .join(' ');

      const logEntry: LogEntry = {
        timestamp: new Date().toISOString(),
        level,
        message,
        data: args.length > 1 ? args.slice(1) : undefined,
        source: 'FRONTEND',
      };

      BrowserLogCollector.logQueue.push(logEntry);

      // 如果队列达到批量大小或最大大小，发送日志
      if (
        BrowserLogCollector.logQueue.length >= BrowserLogCollector.BATCH_SIZE ||
        BrowserLogCollector.logQueue.length >= BrowserLogCollector.MAX_QUEUE_SIZE
      ) {
        BrowserLogCollector.flushLogs();
      }
    } catch (error) {
      console.error('Failed to capture log:', error);
    }
  }

  /**
   * 发送日志到后端
   */
  static flushLogs(): void {
    if (BrowserLogCollector.logQueue.length === 0) {
      return;
    }

    const logsToSend = [...BrowserLogCollector.logQueue];
    BrowserLogCollector.logQueue = [];

    // 异步发送，不阻塞主线程
    Promise.resolve().then(() => {
      fetch('/api/v1/debug/logs/frontend', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          logs: logsToSend,
        }),
      }).catch((error) => {
        // 如果发送失败，将日志重新加入队列（仅重试一次）
        console.error('Failed to send browser logs to backend:', error);
        if (BrowserLogCollector.logQueue.length < BrowserLogCollector.MAX_QUEUE_SIZE) {
          BrowserLogCollector.logQueue.unshift(...logsToSend);
        }
      });
    });
  }

  /**
   * 手动发送日志（通常在页面关闭前调用）
   */
  static flushLogsManual(): Promise<void> {
    return new Promise((resolve) => {
      if (BrowserLogCollector.logQueue.length === 0) {
        resolve();
        return;
      }

      const logsToSend = [...BrowserLogCollector.logQueue];
      BrowserLogCollector.logQueue = [];

      navigator.sendBeacon(
        '/api/v1/debug/logs/frontend',
        JSON.stringify({ logs: logsToSend })
      );

      resolve();
    });
  }

  /**
   * 获取当前队列中的日志
   */
  static getQueuedLogs(): LogEntry[] {
    return [...BrowserLogCollector.logQueue];
  }

  /**
   * 清空日志队列
   */
  static clearQueue(): void {
    BrowserLogCollector.logQueue = [];
  }

  /**
   * 获取收集器状态
   */
  static getStatus(): { initialized: boolean; queueSize: number } {
    return {
      initialized: BrowserLogCollector.isInitialized,
      queueSize: BrowserLogCollector.logQueue.length,
    };
  }
}

// 在页面加载时初始化
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    BrowserLogCollector.initialize();
  });
} else {
  BrowserLogCollector.initialize();
}

// 在页面卸载前发送日志
window.addEventListener('beforeunload', () => {
  BrowserLogCollector.flushLogs();
  // 同步发送最后的日志
  if (BrowserLogCollector.getQueuedLogs().length > 0) {
    BrowserLogCollector.flushLogsManual();
  }
});

// 每30秒自动发送一次日志
setInterval(() => {
  BrowserLogCollector.flushLogs();
}, 30000);

export default BrowserLogCollector;
