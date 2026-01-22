import React, { useState, useEffect } from 'react';
import api from '../services/api';
import BrowserLogCollector from '../services/logCollector';
import './DebugViewer.css';

interface DebugLog {
  status: string;
  log_file: string;
  content: string;
}

export const DebugViewer: React.FC = () => {
  const [logs, setLogs] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [lastN, setLastN] = useState<number | null>(null);
  const [showFilter, setShowFilter] = useState<'all' | 'backend' | 'frontend'>('all');
  const [frontendLogs, setFrontendLogs] = useState<string[]>([]);
  const [autoRefresh, setAutoRefresh] = useState(true);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const response = await api.get('/debug/logs', {
        params: lastN ? { last_n: lastN } : {}
      });
      const backendLogs = response.data.content;
      
      // 获取前端日志队列
      const queuedLogs = BrowserLogCollector.getQueuedLogs();
      const frontendLogText = queuedLogs
        .map((log: any) => {
          let prefix = `[${log.timestamp}] [${log.level.toUpperCase()}] [FRONTEND]`;
          if (log.data) {
            return `${prefix} ${log.message}\n  DATA: ${JSON.stringify(log.data)}\n`;
          }
          return `${prefix} ${log.message}\n`;
        })
        .join('');

      setFrontendLogs(queuedLogs.map((log: any) => 
        `[${log.timestamp}] [${log.level.toUpperCase()}] ${log.message}`
      ));

      // 根据筛选条件显示日志
      let displayLogs = backendLogs;
      if (showFilter === 'frontend') {
        displayLogs = frontendLogText;
      } else if (showFilter === 'all') {
        displayLogs = frontendLogText + '\n' + backendLogs;
      }

      setLogs(displayLogs);
    } catch (error) {
      console.error('Failed to fetch debug logs:', error);
      setLogs('Failed to fetch debug logs');
    } finally {
      setLoading(false);
    }
  };

  const clearLogs = async () => {
    if (window.confirm('Are you sure you want to clear all debug logs?')) {
      setLoading(true);
      try {
        await api.post('/debug/logs/clear');
        BrowserLogCollector.clearQueue();
        setLogs('Debug logs cleared');
        setFrontendLogs([]);
        setTimeout(fetchLogs, 500);
      } catch (error) {
        console.error('Failed to clear debug logs:', error);
      } finally {
        setLoading(false);
      }
    }
  };

  const testLog = async () => {
    try {
      console.log('Test log from frontend at ' + new Date().toISOString());
      console.info('Test info message');
      console.warn('Test warning message');
      console.error('Test error message');
      
      await api.post('/debug/test', null, {
        params: { message: 'Backend test message at ' + new Date().toISOString() }
      });
      
      // 给日志收集器时间发送
      setTimeout(() => {
        BrowserLogCollector.flushLogs();
        setTimeout(fetchLogs, 200);
      }, 100);
    } catch (error) {
      console.error('Failed to test debug log:', error);
    }
  };

  const flushFrontendLogs = async () => {
    try {
      BrowserLogCollector.flushLogs();
      console.log('Frontend logs flushed');
      setTimeout(fetchLogs, 500);
    } catch (error) {
      console.error('Failed to flush frontend logs:', error);
    }
  };

  useEffect(() => {
    fetchLogs();
    
    let interval: NodeJS.Timeout | null = null;
    if (autoRefresh) {
      interval = setInterval(fetchLogs, 5000); // 每5秒刷新一次
    }
    
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [lastN, showFilter, autoRefresh]);

  return (
    <div className="debug-viewer">
      <div className="debug-header">
        <h2>Debug日志查看器</h2>
        <div className="debug-controls">
          <button onClick={fetchLogs} disabled={loading}>
            {loading ? '加载中...' : '刷新日志'}
          </button>
          <button onClick={testLog} disabled={loading}>
            测试日志
          </button>
          <button onClick={flushFrontendLogs} disabled={loading}>
            推送前端日志
          </button>
          <button onClick={clearLogs} disabled={loading} style={{ backgroundColor: '#ff4444' }}>
            清空日志
          </button>
          <label style={{ marginLeft: '10px' }}>
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
            />
            自动刷新
          </label>
          <select 
            value={showFilter} 
            onChange={(e) => setShowFilter(e.target.value as any)}
            style={{ marginLeft: '10px' }}
          >
            <option value="all">全部日志</option>
            <option value="backend">后端日志</option>
            <option value="frontend">前端日志</option>
          </select>
          <select 
            value={lastN || ''} 
            onChange={(e) => setLastN(e.target.value ? parseInt(e.target.value) : null)}
            style={{ marginLeft: '10px' }}
          >
            <option value="">显示全部</option>
            <option value="50">最后50行</option>
            <option value="100">最后100行</option>
            <option value="200">最后200行</option>
          </select>
        </div>
      </div>
      <div className="debug-stats">
        <span>前端日志队列: {frontendLogs.length} 条</span>
        <span style={{ marginLeft: '20px' }}>收集器状态: {BrowserLogCollector.getStatus().initialized ? '✓ 已初始化' : '✗ 未初始化'}</span>
      </div>
      <div className="debug-content">
        <pre>{logs}</pre>
      </div>
    </div>
  );
};

export default DebugViewer;

