// types/label-studio.ts

export interface Config {
  // 标注配置，通常是XML字符串
}

export interface Interface {
  // LS界面接口类型
}

export interface Task {
  id: number;
  data: {
    image: string;
  };
  annotations?: Array<{
    id: string;
    lead_time: number;
    result: Array<any>;
    was_cancelled: boolean;
  }>;
}

export interface User {
  id: number;
  firstName: string;
  lastName: string;
}