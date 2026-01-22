import React, { useState, useEffect } from 'react';
import { Card, Row, Col, Button, Form, Input, Select, Tag, Space, Empty, message, Divider, Collapse, Modal, ColorPicker } from 'antd';
import { PlusOutlined, DeleteOutlined, EditOutlined, SaveOutlined } from '@ant-design/icons';
import { projectApi } from '../services/api';
import type { Color } from 'antd/es/color-picker';

interface LabelConfig {
  id?: number;
  project_id: number;
  annotation_type: string;
  labels: string[];
  colors?: string[];
  created_at?: string;
  updated_at?: string;
}

interface LabelConfigPageProps {
  projectId: number;
  projectName: string;
}

const ANNOTATION_TYPES = [
  { value: 'bbox', label: '矩形框标注 (Bounding Box)' },
  { value: 'polygon', label: '多边形标注 (Polygon)' },
  { value: 'brush', label: '笔刷标注 (Brush)' },
  { value: 'keypoint', label: '关键点标注 (Keypoint)' },
];

const COLORS = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#FFA07A', '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E2'];

const LabelConfigPage: React.FC<LabelConfigPageProps> = ({ projectId, projectName }) => {
  const [configs, setConfigs] = useState<LabelConfig[]>([]);
  const [loading, setLoading] = useState(false);
  const [editingType, setEditingType] = useState<string | null>(null);
  const [form] = Form.useForm();

  // 加载配置
  const loadConfigs = async () => {
    setLoading(true);
    try {
      const response = await projectApi.getLabelConfigs(projectId);
      setConfigs(response.data || []);
    } catch (error) {
      console.error('Failed to load label configs:', error);
      message.error('加载标签配置失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadConfigs();
  }, [projectId]);

  // 添加标签
  const handleAddLabel = async (annotationType: string) => {
    const config = configs.find(c => c.annotation_type === annotationType);
    const newLabel = `标签${(config?.labels.length || 0) + 1}`;
    
    try {
      await projectApi.updateLabelConfig(projectId, annotationType, {
        annotation_type: annotationType,
        labels: [...(config?.labels || []), newLabel],
        colors: [...(config?.colors || []), COLORS[(config?.labels.length || 0) % COLORS.length]]
      });
      message.success('标签已添加');
      loadConfigs();
    } catch (error) {
      message.error('添加标签失败');
    }
  };

  // 删除标签
  const handleDeleteLabel = async (annotationType: string, index: number) => {
    const config = configs.find(c => c.annotation_type === annotationType);
    if (!config) return;

    const newLabels = config.labels.filter((_, i) => i !== index);
    const newColors = (config.colors || []).filter((_, i) => i !== index);

    try {
      await projectApi.updateLabelConfig(projectId, annotationType, {
        annotation_type: annotationType,
        labels: newLabels,
        colors: newColors
      });
      message.success('标签已删除');
      loadConfigs();
    } catch (error) {
      message.error('删除标签失败');
    }
  };

  // 编辑标签
  const handleEditLabel = async (annotationType: string, index: number, newName: string) => {
    const config = configs.find(c => c.annotation_type === annotationType);
    if (!config) return;

    const newLabels = [...config.labels];
    newLabels[index] = newName;

    try {
      await projectApi.updateLabelConfig(projectId, annotationType, {
        annotation_type: annotationType,
        labels: newLabels,
        colors: config.colors
      });
      message.success('标签已更新');
      loadConfigs();
    } catch (error) {
      message.error('更新标签失败');
    }
  };

  // 更新颜色
  const handleUpdateColor = async (annotationType: string, index: number, color: string) => {
    const config = configs.find(c => c.annotation_type === annotationType);
    if (!config) return;

    const newColors = [...(config.colors || [])];
    newColors[index] = color;

    try {
      await projectApi.updateLabelConfig(projectId, annotationType, {
        annotation_type: annotationType,
        labels: config.labels,
        colors: newColors
      });
      message.success('颜色已更新');
      loadConfigs();
    } catch (error) {
      message.error('更新颜色失败');
    }
  };

  const renderAnnotationTypePanel = (type: { value: string; label: string }) => {
    const config = configs.find(c => c.annotation_type === type.value);
    const labels = config?.labels || [];
    const colors = config?.colors || [];

    return (
      <Card 
        key={type.value}
        size="small"
        style={{ marginBottom: '16px' }}
        title={type.label}
        extra={
          <Button
            type="primary"
            size="small"
            icon={<PlusOutlined />}
            onClick={() => handleAddLabel(type.value)}
          >
            添加标签
          </Button>
        }
      >
        {labels.length === 0 ? (
          <Empty
            description="暂无标签"
            style={{ marginTop: '24px', marginBottom: '24px' }}
          />
        ) : (
          <div>
            {labels.map((label, index) => (
              <div
                key={index}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '12px',
                  marginBottom: '8px',
                  backgroundColor: '#f5f5f5',
                  borderRadius: '4px'
                }}
              >
                {/* 颜色选择器 */}
                <div
                  style={{
                    width: '32px',
                    height: '32px',
                    backgroundColor: colors[index] || '#1890ff',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    border: '2px solid #d9d9d9'
                  }}
                  onClick={() => {
                    const newColor = prompt('输入颜色代码(如#FF6B6B):', colors[index] || '#1890ff');
                    if (newColor) {
                      handleUpdateColor(type.value, index, newColor);
                    }
                  }}
                  title="点击修改颜色"
                />

                {/* 标签文本 */}
                <Input
                  defaultValue={label}
                  onBlur={(e) => {
                    if (e.target.value !== label) {
                      handleEditLabel(type.value, index, e.target.value);
                    }
                  }}
                  style={{ flex: 1 }}
                />

                {/* 删除按钮 */}
                <Button
                  type="text"
                  danger
                  size="small"
                  icon={<DeleteOutlined />}
                  onClick={() => handleDeleteLabel(type.value, index)}
                />
              </div>
            ))}
          </div>
        )}
      </Card>
    );
  };

  return (
    <div style={{ padding: '24px' }}>
      <div style={{ marginBottom: '24px' }}>
        <h2>标签配置管理</h2>
        <p style={{ color: '#666', marginTop: '8px' }}>
          为项目 <strong>{projectName}</strong> 配置各类标注的标签和颜色
        </p>
      </div>

      {loading ? (
        <Card loading style={{ minHeight: '400px' }} />
      ) : configs.length === 0 ? (
        <Empty
          description="暂无配置数据"
          style={{ marginTop: '100px' }}
        />
      ) : (
        <div>
          {ANNOTATION_TYPES.map(type => renderAnnotationTypePanel(type))}
        </div>
      )}

      <Divider />
      <div style={{ backgroundColor: '#f9f9f9', padding: '16px', borderRadius: '4px' }}>
        <h4>💡 使用说明</h4>
        <ul>
          <li>点击颜色块可修改标签颜色</li>
          <li>直接编辑文本框修改标签名称</li>
          <li>点击删除按钮移除不需要的标签</li>
          <li>点击"添加标签"按钮为每种标注类型添加新标签</li>
        </ul>
      </div>
    </div>
  );
};

export default LabelConfigPage;
