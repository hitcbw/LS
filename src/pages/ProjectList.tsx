// pages/ProjectList.tsx
import React, { useEffect, useState } from 'react';
import { Card, Button, Row, Col, Space, Typography, Progress, Tag, Popconfirm } from 'antd';
import { PlusOutlined, DeleteOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import ProjectModal from '../components/ProjectModal';
import useProjectStore from '../stores/projectStore';
import { Project } from '../types';

const { Title } = Typography;

const ProjectList: React.FC = () => {
  const navigate = useNavigate();
  const [modalVisible, setModalVisible] = useState(false);
  const projects = useProjectStore(state => state.projects);
  const loading = useProjectStore(state => state.loading);
  const error = useProjectStore(state => state.error);
  const loadProjects = useProjectStore(state => state.loadProjects);
  const deleteProject = useProjectStore(state => state.deleteProject);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  const handleDeleteProject = async (id: number) => {
    await deleteProject(id);
  };

  const getTaskTypeTag = (taskType: string) => {
    switch(taskType) {
      case 'object_detection':
        return <Tag color="blue">目标检测</Tag>;
      case 'instance_segmentation':
        return <Tag color="green">实例分割</Tag>;
      default:
        return <Tag>{taskType}</Tag>;
    }
  };

  return (
    <div style={{ padding: '24px' }}>
      <div style={{ marginBottom: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Title level={2}>项目管理</Title>
        <Button 
          type="primary" 
          icon={<PlusOutlined />} 
          onClick={() => setModalVisible(true)}
        >
          新建项目
        </Button>
      </div>

      {error && (
        <div style={{ marginBottom: 16 }}>
          <Typography.Text type="danger">{error}</Typography.Text>
        </div>
      )}

      <Row gutter={[24, 24]}>
        {projects.map((project: Project) => (
          <Col xs={24} sm={12} md={8} lg={6} key={project.id}>
            <Card
              hoverable
              style={{ borderRadius: '8px', height: '100%' }}
              onClick={() => navigate(`/workspace/${project.id}`)}
            >
              <Space direction="vertical" style={{ width: '100%' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
                  <div>
                    <Title level={4} style={{ margin: 0 }}>{project.name}</Title>
                    {getTaskTypeTag(project.task_type)}
                  </div>
                  <Popconfirm
                    title="确定要删除这个项目吗？"
                    onConfirm={() => handleDeleteProject(project.id)}
                    okText="是"
                    cancelText="否"
                  >
                    <Button 
                      type="text" 
                      danger 
                      icon={<DeleteOutlined />}
                      onClick={(e) => e.stopPropagation()}
                    />
                  </Popconfirm>
                </div>
                
                {project.description && (
                  <Typography.Paragraph 
                    type="secondary" 
                    ellipsis={{ rows: 2 }} 
                    style={{ margin: '8px 0' }}
                  >
                    {project.description}
                  </Typography.Paragraph>
                )}
                
                <div style={{ marginTop: 'auto' }}>
                  <div style={{ marginBottom: '8px' }}>
                    <Typography.Text strong>标注进度</Typography.Text>
                  </div>
                  <Progress 
                    percent={project.total_images ? Math.round((project.annotated_images / project.total_images) * 100) : 0} 
                    size="small" 
                  />
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '4px' }}>
                    <span>{project.annotated_images}/{project.total_images} 张</span>
                    <span>
                      {project.total_images ? Math.round((project.annotated_images / project.total_images) * 100) : 0}%
                    </span>
                  </div>
                </div>
              </Space>
            </Card>
          </Col>
        ))}
      </Row>

      <ProjectModal 
        visible={modalVisible} 
        onClose={() => setModalVisible(false)} 
      />
    </div>
  );
};

export default ProjectList;