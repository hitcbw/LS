// components/LabelConfigManager.tsx
import React, { useState, useEffect } from 'react';
import { Card, Form, Input, Button, Space, Table, Modal, Tag, message, Divider, Tooltip } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, SaveOutlined } from '@ant-design/icons';
import { projectApi } from '../services/api';

interface LabelConfig {
  id: number;
  project_id: number;
  annotation_type: string;
  labels: string[];
  created_at: string;
  updated_at?: string;
}

interface LabelConfigManagerProps {
  projectId: number;
}

const LabelConfigManager: React.FC<LabelConfigManagerProps> = ({ projectId }) => {
  const [configs, setConfigs] = useState<LabelConfig[]>([]);
  const [loading, setLoading] = useState(false);
  const [editingType, setEditingType] = useState<string | null>(null);
  const [editForm] = Form.useForm();

  // 标注类型选项
  const annotationTypes = [
    { value: 'bbox', label: '矩形框标注' },
    { value: 'polygon', label: '多边形标注' },
    { value: 'keypoint', label: '关键点标注' },
    { value: 'brush', label: '笔刷标注' }
  ];

  useEffect(() => {
    loadConfigs();
  }, [projectId]);

  const loadConfigs = async () => {
    try {
      setLoading(true);
      const response = await projectApi.getLabelConfigs(projectId);
      setConfigs(response.data || []);
    } catch (error) {
      console.error('Failed to load label configs:', error);
      message.error('加载标签配置失败');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (config: LabelConfig) => {
    setEditingType(config.annotation_type);
    editForm.setFieldsValue({
      annotation_type: config.annotation_type,
      labels: config.labels.join(', ')
    });
  };

  const handleSave = async () => {
    try {
      const values = await editForm.validateFields();
      const labels = values.labels
        .split(',')
        .map((label: string) => label.trim())
        .filter((label: string) => label);

      if (labels.length === 0) {
        message.warning('请输入至少一个标签');
        return;
      }

      const existingConfig = configs.find(c => c.annotation_type === values.annotation_type);

      if (existingConfig && existingConfig.id > 0) {
        // 更新现有配置
        await projectApi.updateLabelConfig(projectId, values.annotation_type, {
          annotation_type: values.annotation_type,
          labels: labels
        });
      } else {
        // 创建新配置
        await projectApi.createLabelConfig(projectId, {
          annotation_type: values.annotation_type,
          labels: labels
        });
      }

      message.success('保存成功');
      setEditingType(null);
      editForm.resetFields();
      loadConfigs();
    } catch (error) {
      console.error('Failed to save label config:', error);
      message.error('保存失败');
    }
  };

  const handleCancel = () => {
    setEditingType(null);
    editForm.resetFields();
  };

  const columns = [
    {
      title: '标注类型',
      dataIndex: 'annotation_type',
      key: 'annotation_type',
      width: 150,
      render: (text: string) => {
        const typeObj = annotationTypes.find(t => t.value === text);
        return <Tag color="blue">{typeObj?.label || text}</Tag>;
      }
    },
    {
      title: '标签列表',
      dataIndex: 'labels',
      key: 'labels',
      render: (labels: string[]) => (
        <div>
          {labels.map((label, idx) => (
            <Tag key={idx} color="cyan" style={{ marginRight: 4, marginBottom: 4 }}>
              {label}
            </Tag>
          ))}
        </div>
      )
    },
    {
      title: '操作',
      key: 'action',
      width: 120,
      render: (_: any, record: LabelConfig) => (
        <Space size="small">
          <Tooltip title="编辑">
            <Button
              type="text"
              size="small"
              icon={<EditOutlined />}
              onClick={() => handleEdit(record)}
            />
          </Tooltip>
        </Space>
      )
    }
  ];

  return (
    <div style={{ padding: '24px' }}>
      <Card title="标签配置管理" loading={loading}>
        <p style={{ color: '#666', marginBottom: 16 }}>
          为不同的标注类型配置对应的标签，使标注工作更加规范和高效。
        </p>

        {editingType ? (
          <div style={{ marginBottom: 24, padding: 16, backgroundColor: '#fafafa', borderRadius: 4 }}>
            <Form
              form={editForm}
              layout="vertical"
              onFinish={handleSave}
            >
              <Form.Item
                label="标注类型"
                name="annotation_type"
              >
                <span style={{ fontWeight: 600 }}>
                  {annotationTypes.find(t => t.value === editingType)?.label}
                </span>
              </Form.Item>

              <Form.Item
                label="标签列表 (逗号分隔)"
                name="labels"
                rules={[{ required: true, message: '请输入至少一个标签' }]}
                tooltip="输入标签，用逗号分隔。例如: 人, 车, 自行车"
              >
                <Input.TextArea rows={4} placeholder="输入标签，用逗号分隔" />
              </Form.Item>

              <Space>
                <Button type="primary" icon={<SaveOutlined />} onClick={handleSave}>
                  保存
                </Button>
                <Button onClick={handleCancel}>
                  取消
                </Button>
              </Space>
            </Form>
          </div>
        ) : null}

        <Table
          columns={columns}
          dataSource={configs}
          rowKey="annotation_type"
          pagination={false}
          size="small"
          bordered
        />

        <Divider />

        <div style={{ marginTop: 16 }}>
          <h4>快速编辑</h4>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {annotationTypes.map(type => {
              const existing = configs.find(c => c.annotation_type === type.value);
              return (
                <Button
                  key={type.value}
                  type={existing ? 'default' : 'dashed'}
                  onClick={() => handleEdit(existing || { 
                    id: 0,
                    project_id: projectId,
                    annotation_type: type.value,
                    labels: [],
                    created_at: new Date().toISOString()
                  })}
                >
                  {type.label}
                </Button>
              );
            })}
          </div>
        </div>
      </Card>
    </div>
  );
};

export default LabelConfigManager;
