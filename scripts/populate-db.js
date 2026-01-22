// scripts/populate-db.js
const { createProject, getProjects, createAnnotation, getAnnotationsByImage, getImagesByProject } = require('./api-service');

async function populateDatabase() {
  console.log('开始填充数据库...');
  
  try {
    // 创建一些示例项目
    const projectNames = [
      { name: '行人检测项目', description: '城市街道行人检测', task_type: 'object_detection' },
      { name: '车辆识别项目', description: '不同类型车辆识别', task_type: 'object_detection' },
      { name: '宠物识别项目', description: '猫狗品种识别', task_type: 'object_detection' },
      { name: '交通标志项目', description: '交通标志识别', task_type: 'object_detection' },
      { name: '医学影像项目', description: 'X光片异常检测', task_type: 'instance_segmentation' },
      { name: '工业质检项目', description: '产品缺陷检测', task_type: 'object_detection' },
      { name: '农业监测项目', description: '作物病虫害检测', task_type: 'object_detection' },
      { name: '安防监控项目', description: '异常行为检测', task_type: 'object_detection' }
    ];
    
    // 创建项目
    const createdProjects = [];
    for (const projectData of projectNames) {
      console.log(`创建项目: ${projectData.name}`);
      const project = await createProject(projectData);
      createdProjects.push(project);
    }
    
    console.log(`成功创建 ${createdProjects.length} 个项目`);
    
    // 为每个项目添加一些示例图片和标注
    for (const project of createdProjects) {
      console.log(`为项目 ${project.name} 添加图片和标注...`);
      
      // 获取该项目的图片
      const images = await getImagesByProject(project.id);
      
      // 为每张图片添加一些标注
      for (const image of images) {
        // 随机决定是否添加标注（70%概率）
        if (Math.random() > 0.3) {
          const numAnnotations = Math.floor(Math.random() * 5) + 1; // 1-5个标注
          
          for (let i = 0; i < numAnnotations; i++) {
            const labels = ['人', '车', '猫', '狗', '自行车', '交通灯', '交通标志'];
            const label = labels[Math.floor(Math.random() * labels.length)];
            
            // 生成随机坐标和尺寸
            const x = Math.floor(Math.random() * (image.width - 50));
            const y = Math.floor(Math.random() * (image.height - 50));
            const width = Math.floor(Math.random() * 100) + 30;
            const height = Math.floor(Math.random() * 100) + 30;
            
            const annotationData = {
              image_id: image.id,
              project_id: project.id,
              label: label,
              annotation_type: 'bbox',
              data: JSON.stringify({ x, y, width, height })
            };
            
            await createAnnotation(annotationData);
          }
        }
      }
    }
    
    console.log('数据库填充完成!');
    
  } catch (error) {
    console.error('填充数据库时出错:', error);
  }
}

// 简单的API服务模拟
const apiService = {
  async createProject(projectData) {
    // 模拟API调用
    return {
      id: Math.floor(Math.random() * 1000),
      ...projectData,
      created_at: new Date().toISOString(),
      total_images: Math.floor(Math.random() * 100) + 10,
      annotated_images: Math.floor(Math.random() * 50),
      unannotated_images: Math.floor(Math.random() * 50) + 10
    };
  },
  
  async getProjects() {
    // 返回示例项目列表
    return [
      { id: 1, name: '行人检测项目', description: '城市街道行人检测', task_type: 'object_detection', created_at: new Date().toISOString(), total_images: 45, annotated_images: 32, unannotated_images: 13 },
      { id: 2, name: '车辆识别项目', description: '不同类型车辆识别', task_type: 'object_detection', created_at: new Date().toISOString(), total_images: 67, annotated_images: 45, unannotated_images: 22 },
      { id: 3, name: '宠物识别项目', description: '猫狗品种识别', task_type: 'object_detection', created_at: new Date().toISOString(), total_images: 23, annotated_images: 12, unannotated_images: 11 },
      { id: 4, name: '交通标志项目', description: '交通标志识别', task_type: 'object_detection', created_at: new Date().toISOString(), total_images: 89, annotated_images: 76, unannotated_images: 13 },
      { id: 5, name: '医学影像项目', description: 'X光片异常检测', task_type: 'instance_segmentation', created_at: new Date().toISOString(), total_images: 34, annotated_images: 15, unannotated_images: 19 },
      { id: 6, name: '工业质检项目', description: '产品缺陷检测', task_type: 'object_detection', created_at: new Date().toISOString(), total_images: 56, annotated_images: 43, unannotated_images: 13 },
      { id: 7, name: '农业监测项目', description: '作物病虫害检测', task_type: 'object_detection', created_at: new Date().toISOString(), total_images: 78, annotated_images: 65, unannotated_images: 13 },
      { id: 8, name: '安防监控项目', description: '异常行为检测', task_type: 'object_detection', created_at: new Date().toISOString(), total_images: 91, annotated_images: 72, unannotated_images: 19 }
    ];
  },
  
  async createAnnotation(annotationData) {
    // 模拟创建标注
    return {
      id: Math.floor(Math.random() * 10000),
      ...annotationData,
      created_at: new Date().toISOString()
    };
  },
  
  async getAnnotationsByImage(imageId) {
    // 模拟获取图片标注
    return [];
  },
  
  async getImagesByProject(projectId) {
    // 模拟获取项目图片
    const numImages = Math.floor(Math.random() * 20) + 5; // 5-25张图片
    const images = [];
    for (let i = 0; i < numImages; i++) {
      images.push({
        id: Math.floor(Math.random() * 1000) + projectId * 100 + i,
        filename: `image_${projectId}_${i}.jpg`,
        filepath: `/uploads/projects/${projectId}/image_${projectId}_${i}.jpg`,
        width: 640,
        height: 480,
        project_id: projectId,
        annotation_status: Math.random() > 0.5 ? 'annotated' : 'unannotated',
        created_at: new Date().toISOString()
      });
    }
    return images;
  }
};

// 如果直接运行此脚本
if (require.main === module) {
  populateDatabase();
}

module.exports = apiService;