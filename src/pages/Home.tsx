// pages/Home.tsx
import React, { useEffect, useState } from 'react';
import { Typography, Card, Row, Col, Input, Tag, Spin, Empty, Button, Image } from 'antd';
import { SearchOutlined, PlusOutlined, FileImageOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import useProjectStore from '../stores/projectStore';

const { Title, Paragraph } = Typography;
const { Search } = Input;

const Home: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  const projects = useProjectStore(state => state.projects);
  const loadProjects = useProjectStore(state => state.loadProjects);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        await loadProjects();
      } catch (error) {
        console.error('Failed to load projects:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [loadProjects]);

  // 过滤项目
  const filteredProjects = projects.filter(project =>
    project.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    project.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    project.task_type.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // 为项目生成标签
  const getProjectTags = (taskType: string) => {
    switch(taskType) {
      case 'object_detection':
        return [<Tag color="blue" key="object_detection">目标检测</Tag>];
      case 'instance_segmentation':
        return [<Tag color="green" key="instance_segmentation">实例分割</Tag>];
      default:
        return [<Tag color="default" key={taskType}>{taskType}</Tag>];
    }
  };

  return (
    <div style={{ padding: '24px' }}>
      <div style={{ marginBottom: '24px' }}>
        <Title level={2}>视觉模型标注平台</Title>
        <Paragraph type="secondary">
          一体化的数据管理、图像标注与模型训练监控平台
        </Paragraph>
      </div>

      <div style={{ marginBottom: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Search
          placeholder="搜索项目..."
          prefix={<SearchOutlined />}
          onChange={(e) => setSearchTerm(e.target.value)}
          style={{ width: 300 }}
          allowClear
        />
        <Button 
          type="primary" 
          icon={<PlusOutlined />} 
          onClick={() => navigate('/projects')}
        >
          新建项目
        </Button>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '40px' }}>
          <Spin size="large" />
        </div>
      ) : filteredProjects.length > 0 ? (
        <Row gutter={[24, 24]}>
          {filteredProjects.map((project) => (
            <Col xs={24} sm={12} md={8} lg={6} key={project.id}>
              <Card
                hoverable
                style={{ height: '100%', borderRadius: '8px', display: 'flex', flexDirection: 'column' }}
                onClick={() => navigate(`/workspace/${project.id}`)}
              >
                <div style={{ textAlign: 'center', padding: '16px' }}>
                  {/* 项目缩略图 */}
                  <div style={{ 
                    width: '100%', 
                    height: '160px', 
                    display: 'flex', 
                    alignItems: 'center', 
                    justifyContent: 'center',
                    backgroundColor: '#f5f5f5',
                    borderRadius: '4px',
                    marginBottom: '12px',
                    overflow: 'hidden'
                  }}>
                    <div style={{
                      width: '100%',
                      height: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: '#fafafa'
                    }}>
                      <div style={{
                        textAlign: 'center'
                      }}>
                        <FileImageOutlined style={{ fontSize: '40px', color: '#bfbfbf' }} />
                        <div style={{ color: '#bfbfbf', fontSize: '12px', marginTop: '8px' }}>
                          项目预览图
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  {/* 项目名称 */}
                  <Title 
                    level={5} 
                    style={{ 
                      margin: '8px 0', 
                      whiteSpace: 'nowrap', 
                      overflow: 'hidden', 
                      textOverflow: 'ellipsis' 
                    }}
                  >
                    {project.name}
                  </Title>
                  
                  {/* 项目描述 */}
                  <Paragraph 
                    type="secondary" 
                    style={{ 
                      margin: '8px 0', 
                      minHeight: '40px', 
                      lineHeight: '1.4',
                    }}
                    ellipsis={{ rows: 2 }}
                  >
                    {project.description || '暂无描述'}
                  </Paragraph>
                </div>
                
                {/* 项目标签和统计信息 - 放在底部 */}
                <div style={{ 
                  marginTop: 'auto',
                  padding: '12px 16px',
                  borderTop: '1px solid #f0f0f0',
                  display: 'flex', 
                  justifyContent: 'center', 
                  flexWrap: 'wrap', 
                  gap: '4px'
                }}>
                  {getProjectTags(project.task_type)}
                  <Tag color="geekblue">{project.total_images} 张图片</Tag>
                  <Tag color="gold">{project.annotated_images} 已标注</Tag>
                </div>
              </Card>
            </Col>
          ))}
        </Row>
      ) : (
        <div style={{ textAlign: 'center', padding: '40px' }}>
          <Empty 
            description={searchTerm ? "没有找到匹配的项目" : "暂无项目，请创建新项目"} 
          />
          {!searchTerm && (
            <Button 
              type="primary" 
              icon={<PlusOutlined />} 
              onClick={() => navigate('/projects')}
              style={{ marginTop: 16 }}
            >
              创建第一个项目
            </Button>
          )}
        </div>
      )}
    </div>
  );
};

export default Home;