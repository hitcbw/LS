// components/TrainingConfig.tsx
import React, { useState } from 'react';
import { Form, Select, InputNumber, Button, Card, Space, Alert } from 'antd';
import { PlayCircleOutlined } from '@ant-design/icons';
import useProjectStore from '../stores/projectStore';

const { Option } = Select;

interface TrainingConfigProps {
  projectId: number;
}

const TrainingConfig: React.FC<TrainingConfigProps> = ({ projectId }) => {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const startTraining = useProjectStore(state => state.startTraining);

  const onFinish = async (values: any) => {
    setLoading(true);
    try {
      await startTraining({
        project_id: projectId,
        model_type: values.model_type,
        epochs: values.epochs,
        batch_size: values.batch_size,
        image_size: values.image_size,
      });
      form.resetFields();
    } catch (error) {
      console.error('Failed to start training:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card title="模型训练配置" style={{ marginBottom: '24px' }}>
      <Form
        form={form}
        layout="vertical"
        onFinish={onFinish}
        initialValues={{
          model_type: 'YOLOv8n',
          epochs: 100,
          batch_size: 16,
          image_size: 640,
        }}
      >
        <Form.Item
          name="model_type"
          label="基础模型"
          rules={[{ required: true, message: '请选择基础模型' }]}
        >
          <Select placeholder="选择基础模型">
            <Option value="YOLOv8n">YOLOv8n (nano)</Option>
            <Option value="YOLOv8s">YOLOv8s (small)</Option>
            <Option value="YOLOv8m">YOLOv8m (medium)</Option>
            <Option value="YOLOv8l">YOLOv8l (large)</Option>
            <Option value="YOLOv8x">YOLOv8x (extra large)</Option>
            <Option value="YOLOv11s">YOLOv11s (small)</Option>
            <Option value="Custom">自定义模型</Option>
          </Select>
        </Form.Item>

        <Form.Item
          name="epochs"
          label="训练轮数 (Epochs)"
          rules={[{ required: true, message: '请输入训练轮数' }]}
        >
          <InputNumber min={1} max={1000} style={{ width: '100%' }} />
        </Form.Item>

        <Form.Item
          name="batch_size"
          label="批次大小 (Batch Size)"
          rules={[{ required: true, message: '请输入批次大小' }]}
        >
          <InputNumber min={1} max={128} style={{ width: '100%' }} />
        </Form.Item>

        <Form.Item
          name="image_size"
          label="输入图像尺寸"
          rules={[{ required: true, message: '请输入图像尺寸' }]}
        >
          <InputNumber min={320} max={1280} step={32} style={{ width: '100%' }} />
        </Form.Item>

        <Form.Item>
          <Button
            type="primary"
            htmlType="submit"
            icon={<PlayCircleOutlined />}
            loading={loading}
            disabled={loading}
          >
            开始训练
          </Button>
        </Form.Item>
      </Form>

      <Alert
        message="训练提示"
        description="选择合适的模型和参数可以平衡训练速度和模型精度。小模型训练快但精度可能较低，大模型精度高但训练时间长。"
        type="info"
        showIcon
      />
    </Card>
  );
};

export default TrainingConfig;