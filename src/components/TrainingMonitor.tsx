// components/TrainingMonitor.tsx
import React, { useState, useEffect, useRef } from 'react';
import { Card, Progress, Statistic, Descriptions, Alert, Switch, Space, Button, message } from 'antd';
import { LoadingOutlined, CheckCircleOutlined, CloseCircleOutlined, ClockCircleOutlined, PlayCircleOutlined, StopOutlined } from '@ant-design/icons';
import useProjectStore from '../stores/projectStore';
import { TrainingJob } from '../types';
import websocketService from '../services/websocketService';

interface TrainingMonitorProps {
  trainingJob: TrainingJob;
}

const TrainingMonitor: React.FC<TrainingMonitorProps> = ({ trainingJob }) => {
  const [autoScroll, setAutoScroll] = useState(true);
  const [logs, setLogs] = useState<string[]>([]);
  const [currentStatus, setCurrentStatus] = useState(trainingJob.status);
  const [progress, setProgress] = useState(Math.round(((trainingJob.current_epoch || 0) / trainingJob.epochs) * 100));
  const [currentEpoch, setCurrentEpoch] = useState(trainingJob.current_epoch || 0);
  const [loss, setLoss] = useState(0);
  const logsEndRef = useRef<HTMLDivElement>(null);
  const cancelTraining = useProjectStore(state => state.cancelTraining);

  // 自动滚动到最新日志
  useEffect(() => {
    if (autoScroll) {
      scrollToBottom();
    }
  }, [logs, autoScroll]);

  const scrollToBottom = () => {
    logsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // 连接WebSocket并订阅训练更新
  useEffect(() => {
    const handleProgressUpdate = (data: { progress: number; epoch: number; loss: number }) => {
      setProgress(data.progress);
      setCurrentEpoch(data.epoch);
      setLoss(data.loss);
    };

    const handleLogMessage = (log: string) => {
      setLogs(prev => [...prev.slice(-49), log]); // 只保留最后50条日志
    };

    const handleStatusChange = (status: 'pending' | 'running' | 'completed' | 'failed' | 'cancelled') => {
      setCurrentStatus(status);
      if (status === 'completed') {
        message.success('训练已完成！');
      } else if (status === 'failed') {
        message.error('训练失败！');
      }
    };

    websocketService.subscribeToTrainingUpdates(
      trainingJob.id,
      handleProgressUpdate,
      handleLogMessage,
      (status: string) => handleStatusChange(status as 'pending' | 'running' | 'completed' | 'failed' | 'cancelled')
    );

    // 清理函数
    return () => {
      websocketService.disconnect();
    };
  }, [trainingJob.id, trainingJob.epochs]);

  // 获取状态图标
  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending':
        return <ClockCircleOutlined style={{ color: '#1890ff' }} />;
      case 'running':
        return <LoadingOutlined style={{ color: '#1890ff' }} />;
      case 'completed':
        return <CheckCircleOutlined style={{ color: '#52c41a' }} />;
      case 'failed':
        return <CloseCircleOutlined style={{ color: '#ff4d4f' }} />;
      case 'cancelled':
        return <StopOutlined style={{ color: '#ff7a45' }} />;
      default:
        return <ClockCircleOutlined style={{ color: '#bfbfbf' }} />;
    }
  };

  // 获取状态文本
  const getStatusText = (status: string) => {
    switch (status) {
      case 'pending':
        return '等待中';
      case 'running':
        return '训练中';
      case 'completed':
        return '已完成';
      case 'failed':
        return '失败';
      case 'cancelled':
        return '已取消';
      default:
        return '未知';
    }
  };

  const handleCancelTraining = async () => {
    try {
      await cancelTraining(trainingJob.id);
      message.info('训练任务已取消');
    } catch (error) {
      message.error('取消训练任务失败');
    }
  };

  return (
    <div>
      <Card title="训练状态监控" style={{ marginBottom: '24px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '24px' }}>
          <Statistic
            title="当前状态"
            value={getStatusText(currentStatus)}
            prefix={getStatusIcon(currentStatus)}
            valueStyle={{ color: currentStatus === 'completed' ? '#52c41a' :
                         currentStatus === 'failed' ? '#ff4d4f' :
                         currentStatus === 'cancelled' ? '#ff7a45' :
                         currentStatus === 'running' ? '#1890ff' : '#bfbfbf' }}
          />
          <Statistic
            title="当前轮次"
            value={currentEpoch}
            suffix={`/ ${trainingJob.epochs}`}
          />
          <Statistic
            title="损失值"
            value={loss.toFixed(4)}
          />
          <Statistic
            title="进度"
            value={progress}
            suffix="%"
          />
        </div>

        <Progress
          percent={progress}
          status={currentStatus === 'running' ? 'active' :
                 currentStatus === 'completed' ? 'success' :
                 currentStatus === 'failed' ? 'exception' :
                 currentStatus === 'cancelled' ? 'normal' : 'normal'}
        />

        <div style={{ marginTop: '16px' }}>
          <Descriptions title="训练配置" bordered column={2}>
            <Descriptions.Item label="模型类型">{trainingJob.model_type}</Descriptions.Item>
            <Descriptions.Item label="批次大小">{trainingJob.batch_size}</Descriptions.Item>
            <Descriptions.Item label="图像尺寸">{trainingJob.image_size}</Descriptions.Item>
            <Descriptions.Item label="训练轮数">{trainingJob.epochs}</Descriptions.Item>
          </Descriptions>
        </div>

        <div style={{ marginTop: '16px', textAlign: 'right' }}>
          {currentStatus === 'running' && (
            <Button
              danger
              icon={<StopOutlined />}
              onClick={handleCancelTraining}
            >
              取消训练
            </Button>
          )}
        </div>
      </Card>

      <Card
        title="实时训练日志"
        extra={
          <Space>
            <span>自动滚动</span>
            <Switch
              checked={autoScroll}
              onChange={setAutoScroll}
              size="small"
            />
          </Space>
        }
      >
        <div
          style={{
            height: '300px',
            overflowY: 'auto',
            backgroundColor: '#000',
            color: '#00ff00',
            padding: '12px',
            fontFamily: 'monospace',
            borderRadius: '4px'
          }}
        >
          {logs.length > 0 ? (
            logs.map((log, index) => (
              <div key={index}>{log}</div>
            ))
          ) : (
            <div style={{ color: '#666' }}>等待训练日志...</div>
          )}
          <div ref={logsEndRef} />
        </div>
      </Card>

      {currentStatus === 'completed' && (
        <Alert
          message="训练完成"
          description="模型训练已成功完成，您可以在评估页面查看训练结果和模型性能。"
          type="success"
          showIcon
          style={{ marginTop: '16px' }}
        />
      )}

      {currentStatus === 'failed' && (
        <Alert
          message="训练失败"
          description="模型训练过程中出现错误，请检查配置参数或联系管理员。"
          type="error"
          showIcon
          style={{ marginTop: '16px' }}
        />
      )}

      {currentStatus === 'cancelled' && (
        <Alert
          message="训练已取消"
          description="训练任务已被用户取消。"
          type="warning"
          showIcon
          style={{ marginTop: '16px' }}
        />
      )}
    </div>
  );
};

export default TrainingMonitor;