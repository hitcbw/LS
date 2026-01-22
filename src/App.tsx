import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ConfigProvider } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import Home from './pages/Home';
import ProjectList from './pages/ProjectList';
import Workspace from './pages/Workspace';
import BrowserLogCollector from './services/logCollector';

function App() {
  useEffect(() => {
    // 初始化浏览器日志收集器
    BrowserLogCollector.initialize();
    
    // 定期刷新日志
    const flushInterval = setInterval(() => {
      BrowserLogCollector.flushLogs();
    }, 60000); // 每60秒刷新一次

    // 在组件卸载时清理
    return () => {
      clearInterval(flushInterval);
    };
  }, []);

  return (
    <ConfigProvider locale={zhCN}>
      <Router>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/projects" element={<ProjectList />} />
          <Route path="/workspace/:projectId" element={<Workspace />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </Router>
    </ConfigProvider>
  );
}

export default App;

