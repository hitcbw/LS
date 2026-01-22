// components/EvaluationReport.tsx
import React from 'react';
import { Card, Table, Descriptions, Statistic, Row, Col, Alert } from 'antd';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { TrainingJob } from '../types';

interface EvaluationReportProps {
  trainingJob: TrainingJob;
}

const EvaluationReport: React.FC<EvaluationReportProps> = ({ trainingJob }) => {
  // 模拟评估数据
  const metricsData = [
    { name: 'Precision', value: 0.85 },
    { name: 'Recall', value: 0.82 },
    { name: 'mAP@0.5', value: 0.78 },
    { name: 'mAP@0.5:0.95', value: 0.52 },
  ];

  const classMetricsData = [
    { class: '人', precision: 0.89, recall: 0.85, 'mAP@0.5': 0.82 },
    { class: '车', precision: 0.78, recall: 0.81, 'mAP@0.5': 0.75 },
    { class: '猫', precision: 0.92, recall: 0.88, 'mAP@0.5': 0.89 },
    { class: '狗', precision: 0.85, recall: 0.79, 'mAP@0.5': 0.81 },
  ];

  const confusionMatrixData = [
    { actual: '人', predicted: '人', count: 120 },
    { actual: '人', predicted: '车', count: 5 },
    { actual: '人', predicted: '猫', count: 2 },
    { actual: '车', predicted: '人', count: 8 },
    { actual: '车', predicted: '车', count: 95 },
    { actual: '车', predicted: '狗', count: 3 },
    { actual: '猫', predicted: '猫', count: 89 },
    { actual: '猫', predicted: '狗', count: 6 },
    { actual: '猫', predicted: '人', count: 1 },
  ];

  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042'];

  return (
    <div>
      <Row gutter={[24, 24]} style={{ marginBottom: '24px' }}>
        <Col span={6}>
          <Card>
            <Statistic 
              title="总训练时间" 
              value={trainingJob.completed_at ? 
                Math.floor((new Date(trainingJob.completed_at).getTime() - new Date(trainingJob.created_at).getTime()) / (1000 * 60)) 
                : Math.floor((Date.now() - new Date(trainingJob.created_at).getTime()) / (1000 * 60))}
              suffix="分钟"
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic 
              title="最终mAP@0.5" 
              value={0.78} 
              precision={3}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic 
              title="最佳Checkpoint" 
              value="epoch_85.pt" 
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic 
              title="模型大小" 
              value="6.2" 
              suffix="MB"
            />
          </Card>
        </Col>
      </Row>

      <Card title="总体性能指标" style={{ marginBottom: '24px' }}>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart
            data={metricsData}
            margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
          >
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" />
            <YAxis domain={[0, 1]} />
            <YAxis yAxisId="right" orientation="right" domain={[0, 1]} />
            <Tooltip />
            <Legend />
            <Bar dataKey="value" name="数值" fill="#8884d8" />
          </BarChart>
        </ResponsiveContainer>
      </Card>

      <Card title="各类别性能指标" style={{ marginBottom: '24px' }}>
        <Table 
          dataSource={classMetricsData} 
          columns={[
            { title: '类别', dataIndex: 'class', key: 'class' },
            { title: 'Precision', dataIndex: 'precision', key: 'precision', sorter: (a: any, b: any) => a.precision - b.precision },
            { title: 'Recall', dataIndex: 'recall', key: 'recall', sorter: (a: any, b: any) => a.recall - b.recall },
            { title: 'mAP@0.5', dataIndex: 'mAP@0.5', key: 'mAP@0.5', sorter: (a: any, b: any) => a['mAP@0.5'] - b['mAP@0.5'] },
          ]}
          rowKey="class"
        />
      </Card>

      <Row gutter={[24, 24]}>
        <Col span={12}>
          <Card title="混淆矩阵">
            <ResponsiveContainer width="100%" height={300}>
              <BarChart
                data={confusionMatrixData}
                margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
                layout="vertical"
              >
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" />
                <YAxis dataKey="actual" type="category" width={80} />
                <Tooltip />
                <Legend />
                <Bar dataKey="count" name="数量" fill="#82ca9d" />
              </BarChart>
            </ResponsiveContainer>
          </Card>
        </Col>
        <Col span={12}>
          <Card title="类别分布">
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={classMetricsData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="mAP@0.5"
                  label={({ payload, percent }) => `${payload.class} ${(percent ? percent * 100 : 0).toFixed(0)}%`}
                >
                  {classMetricsData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => [`${(Number(value) * 100).toFixed(1)}%`, 'mAP@0.5']} />
              </PieChart>
            </ResponsiveContainer>
          </Card>
        </Col>
      </Row>

      <Card title="模型下载" style={{ marginTop: '24px' }}>
        <Alert
          message="模型下载"
          description="训练完成的模型权重文件可以在这里下载。注意：模型文件较大，下载可能需要一些时间。"
          type="info"
          showIcon
          action={
            <a href="#" download>
              <span style={{ color: '#1890ff' }}>下载模型 (.pt)</span>
            </a>
          }
        />
      </Card>
    </div>
  );
};

export default EvaluationReport;