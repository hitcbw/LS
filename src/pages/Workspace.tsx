// pages/Workspace.tsx
import React, { useEffect, useState, useCallback, useRef } from 'react';
import { Layout, Menu, Button, Space, Tooltip, Modal, Progress, message, Divider, Alert } from 'antd';
import {
  AppstoreOutlined,
  UploadOutlined,
  PlayCircleOutlined,
  BarChartOutlined,
  ArrowLeftOutlined,
  SaveOutlined,
  UndoOutlined,
  RedoOutlined,
  SettingOutlined
} from '@ant-design/icons';
import { useNavigate, useParams } from 'react-router-dom';
import useProjectStore from '../stores/projectStore';
import { Project, Image, ToolState } from '../types';
import AnnotationCanvas from '../components/AnnotationCanvas';
import TrainingConfig from '../components/TrainingConfig';
import TrainingMonitor from '../components/TrainingMonitor';
import EvaluationReport from '../components/EvaluationReport';
import LabelConfigManager from '../components/LabelConfigManager';
import LabelConfigPage from './LabelConfigPage';
import { handleKeyboardEvent } from '../utils/keyboardUtils';
import { projectApi } from '../services/api';
import { LabelConfig } from '../types';

const { Header, Sider, Content } = Layout;

const Workspace: React.FC = () => {
  const navigate = useNavigate();
  const { projectId } = useParams<{ projectId: string }>();
  const [activeTab, setActiveTab] = useState('annotate'); // annotate | train | evaluate
  const [uploadModalVisible, setUploadModalVisible] = useState(false);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [labelConfigs, setLabelConfigs] = useState<LabelConfig[]>([]);
  const [currentToolLabelOptions, setCurrentToolLabelOptions] = useState<string[]>([]);
  const annotationCanvasRef = useRef<any>(null);
  const [toolState, setToolState] = useState<ToolState>({
    currentTool: 'select',
    currentLabel: '人',
    brushSize: 5,
    isDrawing: false,
    canvasScale: 1,
    canvasPosition: { x: 0, y: 0 }
  });

  const currentProject = useProjectStore(state => state.currentProject);
  const images = useProjectStore(state => state.images);
  const trainingJobs = useProjectStore(state => state.trainingJobs);
  const loading = useProjectStore(state => state.loading);
  const error = useProjectStore(state => state.error);
  const storeAnnotations = useProjectStore(state => state.annotations) || [];
  const setCurrentProject = useProjectStore(state => state.setCurrentProject);
  const loadImages = useProjectStore(state => state.loadImages);
  const uploadImages = useProjectStore(state => state.uploadImages);
  const addAnnotation = useProjectStore(state => state.addAnnotation);
  const loadAnnotations = useProjectStore(state => state.loadAnnotations);

  // 过滤出当前图片的标注
  const currentImageId = images[selectedImageIndex]?.id;
  const annotations = storeAnnotations.filter((ann: any) => ann.image_id === currentImageId) || [];
  
  // 调试：监看annotations变化
  console.log(`[CANVAS] 当前图片注释过滤 - Image ID: ${currentImageId}, 总注释数: ${storeAnnotations.length}, 当前图片注释数: ${annotations.length}`);

  // 加载项目和图片
  useEffect(() => {
    if (projectId) {
      const projId = parseInt(projectId);
      // 加载项目详情
      const fetchProject = async () => {
        try {
          // 从store获取项目信息
          const allProjects = useProjectStore.getState().projects;
          const project = allProjects.find((p: any) => p.id === projId);
          if (project) {
            setCurrentProject(project);
          } else {
            // 如果store中没有该项目，尝试从API获取
            console.log('Project not found in store, loading from API');
          }
        } catch (error) {
          console.error('Failed to load project:', error);
        }
      };

      fetchProject();
      loadImages(projId);
      
      // 加载标签配置
      loadLabelConfigs(projId);
    }
  }, [projectId, setCurrentProject, loadImages]);

  // 加载标签配置
  const loadLabelConfigs = async (projId: number) => {
    try {
      const response = await projectApi.getLabelConfigs(projId);
      const configs: LabelConfig[] = response.data || [];
      setLabelConfigs(configs);
      
      // 设置当前工具对应的标签选项
      updateCurrentToolLabels(toolState.currentTool, configs);
    } catch (error) {
      console.error('Failed to load label configs:', error);
    }
  };

  // 更新当前工具对应的标签选项
  const updateCurrentToolLabels = (tool: string, configs: LabelConfig[]) => {
    let currentToolType = 'bbox';
    if (tool === 'polygon') currentToolType = 'polygon';
    if (tool === 'brush') currentToolType = 'brush';
    if (tool === 'select') currentToolType = 'bbox'; // 默认显示bbox标签
    
    const config = configs.find(c => c.annotation_type === currentToolType);
    if (config && config.labels && config.labels.length > 0) {
      setCurrentToolLabelOptions(config.labels);
      // 如果当前标签不在新的选项中，更新为第一个
      if (!config.labels.includes(toolState.currentLabel)) {
        setToolState({ ...toolState, currentLabel: config.labels[0] });
      }
    }
  };

  // 加载当前图片的标注
  useEffect(() => {
    if (images[selectedImageIndex]) {
      console.log(`[LOAD] 加载图片标注 - Image ID: ${images[selectedImageIndex].id}, Index: ${selectedImageIndex}`);
      // 加载标注
      loadAnnotations(images[selectedImageIndex].id);
    }
  }, [selectedImageIndex, images, loadAnnotations]);

  // 键盘事件处理
  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    handleKeyboardEvent(
      e,
      toolState,
      setToolState,
      handleSave, // onSave
      prevImage, // onPrevImage
      nextImage, // onNextImage
      handleDeleteSelected, // onDeleteSelected
      handleCancelDrawing, // onCancelDrawing
      handleUndo, // onUndo
      handleRedo // onRedo
    );
  }, [toolState, selectedImageIndex, images]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [handleKeyDown]);

  // 数据保护：离开页面前确认
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (hasUnsavedChanges) {
        e.preventDefault();
        e.returnValue = '您有未保存的更改，确定要离开吗？';
        return '您有未保存的更改，确定要离开吗？';
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [hasUnsavedChanges]);

  const menuItems = [
    { key: 'annotate', label: '数据标注', icon: <AppstoreOutlined /> },
    { key: 'train', label: '模型训练', icon: <PlayCircleOutlined /> },
    { key: 'evaluate', label: '效果评估', icon: <BarChartOutlined /> },
    { key: 'config', label: '标签配置', icon: <SettingOutlined /> },
  ];

  const handleMenuClick = (e: { key: string }) => {
    if (hasUnsavedChanges) {
      const confirmed = window.confirm('您有未保存的更改，确定要切换标签吗？');
      if (!confirmed) return;
    }
    setActiveTab(e.key);
  };

  const handleUploadFiles = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (files && files.length > 0 && projectId) {
      const fileArray = Array.from(files);
      await uploadImages(parseInt(projectId), fileArray);
      message.success(`${fileArray.length} 个文件上传成功`);
      setUploadModalVisible(false);
    }
  };

  const nextImage = () => {
    if (selectedImageIndex < images.length - 1) {
      // 检查是否有未保存的标注
      if (annotations.length > 0 && hasUnsavedChanges) {
        // 有标注且有未保存的更改 - 弹窗提示
        Modal.confirm({
          title: '保存标注?',
          content: '当前图片存在标注，是否保存后切换到下一张图片?',
          okText: '保存',
          cancelText: '不保存',
          onOk: () => {
            handleSave();
            setSelectedImageIndex(selectedImageIndex + 1);
          },
          onCancel: () => {
            // 不保存直接切换
            setHasUnsavedChanges(false);
            setSelectedImageIndex(selectedImageIndex + 1);
          }
        });
      } else {
        // 无标注或已保存 - 直接切换
        setSelectedImageIndex(selectedImageIndex + 1);
      }
    }
  };

  const prevImage = () => {
    if (selectedImageIndex > 0) {
      // 检查是否有未保存的标注
      if (annotations.length > 0 && hasUnsavedChanges) {
        // 有标注且有未保存的更改 - 弹窗提示
        Modal.confirm({
          title: '保存标注?',
          content: '当前图片存在标注，是否保存后切换到上一张图片?',
          okText: '保存',
          cancelText: '不保存',
          onOk: () => {
            handleSave();
            setSelectedImageIndex(selectedImageIndex - 1);
          },
          onCancel: () => {
            // 不保存直接切换
            setHasUnsavedChanges(false);
            setSelectedImageIndex(selectedImageIndex - 1);
          }
        });
      } else {
        // 无标注或已保存 - 直接切换
        setSelectedImageIndex(selectedImageIndex - 1);
      }
    }
  };

  const handleAnnotationAdd = async (annotation: any) => {
    // 直接保存标注到后端
    if (images[selectedImageIndex]) {
      try {
        let annotationData: any = {};
        const annotationType = annotation.type;
        
        console.log(`[SAVE] 保存标注 - Type: ${annotationType}, Label: ${annotation.label}, Image: ${images[selectedImageIndex].id}`);
        
        if (annotationType === 'bbox') {
          annotationData = {
            x: annotation.x,
            y: annotation.y,
            width: annotation.width,
            height: annotation.height
          };
        } else if (annotationType === 'polygon') {
          annotationData = {
            points: annotation.points
          };
        } else if (annotationType === 'brush') {
          annotationData = {
            points: annotation.points,
            brushSize: annotation.brushSize || 5
          };
        } else if (annotationType === 'keypoint') {
          annotationData = {
            points: annotation.points,
            keypointLabels: annotation.keypointLabels
          };
        }

        const result = await addAnnotation({
          image_id: images[selectedImageIndex].id,
          project_id: parseInt(projectId || '0'),
          label: annotation.label || annotationType,
          annotation_type: annotationType,
          data: JSON.stringify(annotationData)
        });
        
        console.log(`[SAVE] ✓ 标注已保存`);
        setHasUnsavedChanges(true);
      } catch (error) {
        console.error('Failed to add annotation:', error);
        message.error('保存标注失败');
      }
    }
  };

  const handleSave = async () => {
    console.log('[WORKSPACE] 触发保存 - 调用AnnotationCanvas');
    if (annotationCanvasRef.current?.saveAnnotations) {
      try {
        annotationCanvasRef.current.saveAnnotations();
        message.success('标注已保存');
        console.log('[WORKSPACE] ✓ 保存成功');
      } catch (error) {
        console.error('[WORKSPACE] ✗ 保存失败:', error);
      }
    } else {
      console.warn('[WORKSPACE] ⚠ AnnotationCanvas ref不可用');
    }
    setHasUnsavedChanges(false);
  };

  const handleAnnotationUpdate = (id: number, data: any) => {
    // 标记有未保存的更改
    setHasUnsavedChanges(true);
  };

  const handleAnnotationDelete = (id: number) => {
    // 标记有未保存的更改
    setHasUnsavedChanges(true);
  };


  const handleDeleteSelected = () => {
    // 实现删除选中项的逻辑
    message.info('删除选中标注');
  };

  const handleCancelDrawing = () => {
    // 实现取消绘制的逻辑
    message.info('取消绘制');
  };

  const handleUndo = () => {
    message.info('撤销操作');
  };

  const handleRedo = () => {
    message.info('重做操作');
  };

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Header className="header" style={{ background: '#fff', padding: '0 24px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <Button
              type="text"
              icon={<ArrowLeftOutlined />}
              onClick={() => {
                if (hasUnsavedChanges) {
                  const confirmed = window.confirm('您有未保存的更改，确定要返回吗？');
                  if (!confirmed) return;
                }
                navigate('/');
              }}
              style={{ marginRight: '16px' }}
            />
            <h2 style={{ margin: 0 }}>{currentProject?.name || '项目加载中'}</h2>
          </div>
          <Space>
            <Tooltip title="撤销 (Ctrl+Z)">
              <Button icon={<UndoOutlined />} onClick={handleUndo} />
            </Tooltip>
            <Tooltip title="重做 (Ctrl+Y)">
              <Button icon={<RedoOutlined />} onClick={handleRedo} />
            </Tooltip>
            <Tooltip title="保存 (Ctrl+S)">
              <Button
                icon={<SaveOutlined />}
                type="primary"
                onClick={handleSave}
                disabled={!hasUnsavedChanges}
              >
                保存
              </Button>
            </Tooltip>
            <Button
              type="primary"
              icon={<UploadOutlined />}
              onClick={() => setUploadModalVisible(true)}
            >
              上传图片
            </Button>
          </Space>
        </div>
      </Header>

      <Layout>
        <Sider width={240} style={{ background: '#fff', borderRight: '1px solid #f0f0f0' }}>
          <Menu
            mode="inline"
            selectedKeys={[activeTab]}
            onClick={handleMenuClick}
            items={menuItems}
            style={{ borderRight: 0, height: '100%' }}
          />
        </Sider>

        <Layout style={{ padding: '24px' }}>
          <Content style={{ background: '#fff', padding: 24, margin: 0, minHeight: 280, borderRadius: '6px' }}>
            {hasUnsavedChanges && (
              <Alert
                message="有未保存的更改"
                type="warning"
                showIcon
                style={{ marginBottom: '16px' }}
              />
            )}

            {activeTab === 'annotate' && (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                  <h3>标注工作台</h3>
                  <div>
                    <span>第 {selectedImageIndex + 1} 张，共 {images.length} 张</span>
                    <Space style={{ marginLeft: '16px' }}>
                      <Button
                        disabled={selectedImageIndex === 0}
                        onClick={prevImage}
                      >
                        上一张 (←)
                      </Button>
                      <Button
                        disabled={selectedImageIndex === images.length - 1}
                        onClick={nextImage}
                      >
                        下一张 (→)
                      </Button>
                    </Space>
                  </div>
                </div>

                {/* 图片列表侧边栏 */}
                <div style={{ display: 'flex', gap: '24px' }}>
                  <div style={{ width: '200px', border: '1px solid #f0f0f0', borderRadius: '6px', padding: '12px' }}>
                    <h4>图片列表</h4>
                    <div style={{ maxHeight: '60vh', overflowY: 'auto' }}>
                      {images.map((img, index) => (
                        <div
                          key={img.id}
                          onClick={() => {
                            // 检查是否有未保存的标注
                            if (annotations.length > 0 && hasUnsavedChanges && selectedImageIndex !== index) {
                              // 有标注且有未保存的更改 - 弹窗提示
                              Modal.confirm({
                                title: '保存标注?',
                                content: '当前图片存在标注，是否保存后切换?',
                                okText: '保存',
                                cancelText: '不保存',
                                onOk: () => {
                                  handleSave();
                                  setSelectedImageIndex(index);
                                },
                                onCancel: () => {
                                  // 不保存直接切换
                                  setHasUnsavedChanges(false);
                                  setSelectedImageIndex(index);
                                }
                              });
                            } else {
                              // 无标注或已保存 - 直接切换
                              setSelectedImageIndex(index);
                            }
                          }}
                          style={{
                            padding: '8px',
                            cursor: 'pointer',
                            backgroundColor: selectedImageIndex === index ? '#e6f7ff' : 'transparent',
                            border: selectedImageIndex === index ? '1px solid #1890ff' : '1px solid transparent',
                            borderRadius: '4px',
                            marginBottom: '8px'
                          }}
                        >
                          <div style={{ fontWeight: selectedImageIndex === index ? 'bold' : 'normal' }}>
                            {img.filename}
                          </div>
                          <div style={{ fontSize: '12px', color: '#888' }}>
                            {img.annotation_status === 'annotated' ? '✓ 已标注' :
                             img.annotation_status === 'skipped' ? '→ 已跳过' : '○ 未标注'}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* 画布区域 */}
                  <div style={{ flex: 1, border: '1px solid #f0f0f0', borderRadius: '6px', padding: '12px' }}>
                    {images[selectedImageIndex] ? (
                      <div>
                        <h4>{images[selectedImageIndex].filename}</h4>
                        <AnnotationCanvas
                          ref={annotationCanvasRef}
                          imageUrl={`http://localhost:8000/${images[selectedImageIndex]?.filepath}`}
                          width={Math.min(800, window.innerWidth - 500)}
                          height={500}
                          toolState={toolState}
                          setToolState={setToolState}
                          annotations={annotations}
                          onAnnotationAdd={handleAnnotationAdd}
                          onAnnotationUpdate={handleAnnotationUpdate}
                          onAnnotationDelete={handleAnnotationDelete}
                        />
                      </div>
                    ) : (
                      <div style={{ height: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <p>暂无图片，请先上传</p>
                      </div>
                    )}
                  </div>

                  {/* 右侧控制面板 */}
                  <div style={{ width: '250px', border: '1px solid #f0f0f0', borderRadius: '6px', padding: '12px' }}>
                    <h4>标签配置</h4>
                    <div style={{ marginBottom: '16px' }}>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '16px' }}>
                        {(currentToolLabelOptions.length > 0 ? currentToolLabelOptions : ['人', '车', '猫', '狗', '自行车', '交通灯']).map(label => (
                          <Button
                            key={label}
                            size="small"
                            type={toolState.currentLabel === label ? 'primary' : 'default'}
                            onClick={() => setToolState({...toolState, currentLabel: label})}
                          >
                            {label}
                          </Button>
                        ))}
                      </div>
                      <Divider>当前标签: {toolState.currentLabel}</Divider>
                    </div>

                    <h4>标注结果</h4>
                    <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
                      {annotations.length > 0 ? (
                        annotations.map((ann: any, idx) => (
                          <div key={idx} style={{
                            padding: '8px',
                            borderBottom: '1px solid #eee',
                            backgroundColor: '#f9f9f9',
                            borderRadius: '4px',
                            marginBottom: '4px'
                          }}>
                            <div><strong>标签:</strong> {ann.label}</div>
                            <div><strong>类型:</strong> {ann.annotation_type}</div>
                            <div><strong>数据:</strong> {typeof ann.data === 'string' ? ann.data.substring(0, 50) : JSON.stringify(ann.data).substring(0, 50)}</div>
                          </div>
                        ))
                      ) : (
                        <p>暂无标注结果</p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'train' && (
              <div>
                <h3>模型训练中心</h3>
                {currentProject && (
                  <>
                    <TrainingConfig projectId={currentProject.id} />
                    {trainingJobs.length > 0 ? (
                      <TrainingMonitor trainingJob={trainingJobs[0]} />
                    ) : (
                      <Alert
                        message="暂无训练任务"
                        description="请先配置并启动训练任务"
                        type="info"
                        showIcon
                      />
                    )}
                  </>
                )}
              </div>
            )}

            {activeTab === 'evaluate' && (
              <div>
                <h3>效果评估</h3>
                {trainingJobs.length > 0 ? (
                  <EvaluationReport trainingJob={trainingJobs[0]} />
                ) : (
                  <Alert
                    message="暂无训练结果"
                    description="请先完成模型训练以查看评估报告"
                    type="info"
                    showIcon
                  />
                )}
              </div>
            )}

            {activeTab === 'config' && currentProject && (
              <LabelConfigPage projectId={currentProject.id} projectName={currentProject.name} />
            )}
          </Content>
        </Layout>
      </Layout>

      <Modal
        title="上传图片"
        open={uploadModalVisible}
        onCancel={() => setUploadModalVisible(false)}
        footer={null}
      >
        <input
          type="file"
          multiple
          accept="image/*"
          onChange={handleUploadFiles}
          style={{ width: '100%', padding: '20px', border: '2px dashed #d9d9d9', borderRadius: '6px', textAlign: 'center' }}
        />
        <p style={{ textAlign: 'center', marginTop: '10px' }}>支持拖拽上传，单次最多可上传50张图片</p>
      </Modal>
    </Layout>
  );
};

export default Workspace;