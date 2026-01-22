// components/ProjectModal.tsx
import React, { useState } from 'react';
import { Modal, Form, Input, Select, Button, Upload, message, Tag, Tooltip } from 'antd';
import { UploadOutlined, CheckCircleOutlined, CloseCircleOutlined } from '@ant-design/icons';
import useProjectStore from '../stores/projectStore';
import type { RcFile, UploadFile } from 'antd/es/upload';

const { Option } = Select;

interface ProjectModalProps {
  visible: boolean;
  onClose: () => void;
}

interface FileStatus {
  uid: string;
  status: 'success' | 'error' | 'uploading';
  error?: string;
}

const ProjectModal: React.FC<ProjectModalProps> = ({ visible, onClose }) => {
  const [form] = Form.useForm();
  const [uploading, setUploading] = useState(false);
  const [fileList, setFileList] = useState<UploadFile[]>([]);
  const [fileStatuses, setFileStatuses] = useState<Record<string, FileStatus>>({});
  const createProject = useProjectStore(state => state.createProject);
  const uploadImages = useProjectStore(state => state.uploadImages);
  const loadProjects = useProjectStore(state => state.loadProjects);

  const handleOk = async () => {
    try {
      const values = await form.validateFields();

      // 创建项目
      const projectData = {
        name: values.name,
        description: values.description,
        task_type: values.task_type
      };

      await createProject(projectData);

      // 如果有上传文件，则上传到该项目
      if (fileList.length > 0) {
        setUploading(true);
        
        // 重置文件状态
        const newFileStatuses: Record<string, FileStatus> = {};
        fileList.forEach(file => {
          newFileStatuses[file.uid] = { uid: file.uid, status: 'uploading' };
        });
        setFileStatuses(newFileStatuses);

        // 重新获取项目列表以获取最新的项目ID
        await loadProjects(); // 确保项目列表是最新的
        const allProjects = useProjectStore.getState().projects;
        const latestProject = allProjects.reduce((latest, project) =>
          project.id > latest.id ? project : latest,
          { id: 0 } as any // 类型断言
        );

        if (latestProject && latestProject.id) {
          // 提取有效的文件对象
          const files = fileList
            .map(item => item.originFileObj || item as unknown as File)
            .filter(Boolean) as File[];

          try {
            await uploadImages(latestProject.id, files);
            
            // 更新所有文件为成功状态
            const updatedStatuses = { ...newFileStatuses };
            fileList.forEach(file => {
              updatedStatuses[file.uid] = { uid: file.uid, status: 'success' };
            });
            setFileStatuses(updatedStatuses);
            
            message.success(`${files.length} 个文件上传成功`);
          } catch (uploadError: any) {
            // 更新所有文件为错误状态
            const updatedStatuses = { ...newFileStatuses };
            fileList.forEach(file => {
              updatedStatuses[file.uid] = { 
                uid: file.uid, 
                status: 'error', 
                error: uploadError.response?.data?.detail || uploadError.message || '上传失败' 
              };
            });
            setFileStatuses(updatedStatuses);
            
            message.error(`文件上传失败: ${uploadError.response?.data?.detail || uploadError.message}`);
          }
        } else {
          setUploading(false);
          
          // 设置所有文件为错误状态
          const updatedStatuses = { ...fileStatuses };
          fileList.forEach(file => {
            updatedStatuses[file.uid] = { 
              uid: file.uid, 
              status: 'error', 
              error: '无法获取新创建的项目' 
            };
          });
          setFileStatuses(updatedStatuses);
          
          message.error('无法获取新创建的项目');
        }
      } else {
        message.success(`项目创建成功`);
      }

      form.resetFields();
      setFileList([]);
      setTimeout(() => {
        setFileStatuses({});
        onClose();
      }, 1000); // 短暂延迟以便用户看到上传结果
    } catch (error: any) {
      console.error('Failed to create project:', error);
      
      // 设置所有文件为错误状态
      const updatedStatuses = { ...fileStatuses };
      fileList.forEach(file => {
        if (!updatedStatuses[file.uid]) {
          updatedStatuses[file.uid] = { 
            uid: file.uid, 
            status: 'error', 
            error: error.response?.data?.detail || error.message || '项目创建失败' 
          };
        }
      });
      setFileStatuses(updatedStatuses);
      
      message.error('创建项目失败');
    }
  };

  const handleCancel = () => {
    form.resetFields();
    setFileList([]);
    setFileStatuses({});
    onClose();
  };

  const beforeUpload = (file: RcFile) => {
    // 只允许图片文件
    const isImage = file.type.startsWith('image/');
    if (!isImage) {
      message.error('只能上传图片文件!');
    }
    return isImage;
  };

  // 自定义渲染上传列表
  const customItemRender = (originNode: React.ReactNode, file: UploadFile<any>) => {
    const status = fileStatuses[file.uid];
    
    let fileNameStyle: React.CSSProperties = { marginRight: 8 };
    let iconElement: React.ReactNode = null;
    
    if (status) {
      if (status.status === 'success') {
        fileNameStyle = { ...fileNameStyle, color: 'green' };
        iconElement = <CheckCircleOutlined style={{ color: 'green', marginLeft: 8 }} />;
      } else if (status.status === 'error') {
        fileNameStyle = { ...fileNameStyle, color: 'red' };
        iconElement = <CloseCircleOutlined style={{ color: 'red', marginLeft: 8 }} />;
      } else if (status.status === 'uploading') {
        fileNameStyle = { ...fileNameStyle, color: '#1890ff' }; // 蓝色表示上传中
      }
    }
    
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '4px 0' }}>
        <div style={{ display: 'flex', alignItems: 'center' }}>
          {status?.status === 'error' && status.error ? (
            <Tooltip title={status.error}>
              <span style={fileNameStyle}>{file.name}</span>
            </Tooltip>
          ) : (
            <span style={fileNameStyle}>{file.name}</span>
          )}
          {iconElement}
        </div>
        {originNode} {/* 显示原始的删除按钮 */}
      </div>
    );
  };

  return (
    <Modal
      title="新建项目"
      open={visible}
      onOk={handleOk}
      onCancel={handleCancel}
      okButtonProps={{ loading: uploading }}
      width={600}
    >
      <Form
        form={form}
        layout="vertical"
        initialValues={{ task_type: 'object_detection' }}
      >
        <Form.Item
          name="name"
          label="项目名称"
          rules={[{ required: true, message: '请输入项目名称' }]}
        >
          <Input placeholder="输入项目名称" />
        </Form.Item>

        <Form.Item
          name="description"
          label="项目描述"
        >
          <Input.TextArea rows={3} placeholder="输入项目描述" />
        </Form.Item>

        <Form.Item
          name="task_type"
          label="任务类型"
          rules={[{ required: true, message: '请选择任务类型' }]}
        >
          <Select placeholder="选择任务类型">
            <Option value="object_detection">目标检测</Option>
            <Option value="instance_segmentation">实例分割</Option>
          </Select>
        </Form.Item>

        <Form.Item label="数据导入">
          <Upload
            multiple
            accept="image/*"
            beforeUpload={beforeUpload}
            onChange={({ fileList }) => setFileList(fileList)}
            fileList={fileList}
            maxCount={50} // 最多同时上传50个文件
            itemRender={customItemRender} // 自定义渲染上传列表项
          >
            <Button icon={<UploadOutlined />}>选择图片文件</Button>
          </Upload>
          <div style={{ marginTop: 8, fontSize: '12px', color: '#888' }}>
            支持拖拽上传，最多可选择50个图片文件
          </div>
        </Form.Item>
      </Form>
    </Modal>
  );
};

export default ProjectModal;