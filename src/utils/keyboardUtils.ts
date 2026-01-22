// utils/keyboardUtils.ts
import { ToolState } from '../types';

// 定义快捷键映射
export const KEYBOARD_SHORTCUTS: { [key: string]: string } = {
  'w': 'bbox_tool',
  'p': 'polygon_tool',
  'b': 'brush_tool',
  'e': 'eraser_tool',
  's': 'select_tool',
  'z': 'undo',
  'y': 'redo',
  'ctrl+s': 'save',
  'ctrl+z': 'undo',
  'ctrl+y': 'redo',
  'arrowleft': 'prev_image',
  'arrowright': 'next_image',
  'enter': 'submit_annotation',
  'delete': 'delete_selected',
  'escape': 'cancel_drawing',
};

// 处理键盘事件
export const handleKeyboardEvent = (
  e: KeyboardEvent, 
  toolState: ToolState, 
  setToolState: (toolState: ToolState) => void,
  onSave?: () => void,
  onPrevImage?: () => void,
  onNextImage?: () => void,
  onDeleteSelected?: () => void,
  onCancelDrawing?: () => void,
  onUndo?: () => void,
  onRedo?: () => void
) => {
  // 防止在输入框等元素上触发快捷键
  if (['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement).tagName)) {
    return;
  }

  // 构建组合键字符串
  let key = e.key.toLowerCase();
  if (e.ctrlKey) key = 'ctrl+' + key;
  if (e.shiftKey) key = 'shift+' + key;
  if (e.altKey) key = 'alt+' + key;

  switch (KEYBOARD_SHORTCUTS[key]) {
    case 'bbox_tool':
      e.preventDefault();
      setToolState({ ...toolState, currentTool: 'bbox' });
      break;
    case 'polygon_tool':
      e.preventDefault();
      setToolState({ ...toolState, currentTool: 'polygon' });
      break;
    case 'brush_tool':
      e.preventDefault();
      setToolState({ ...toolState, currentTool: 'brush' });
      break;
    case 'eraser_tool':
      e.preventDefault();
      setToolState({ ...toolState, currentTool: 'select' as any });
      break;
    case 'select_tool':
      e.preventDefault();
      setToolState({ ...toolState, currentTool: 'select' });
      break;
    case 'save':
      e.preventDefault();
      onSave?.();
      break;
    case 'prev_image':
      e.preventDefault();
      onPrevImage?.();
      break;
    case 'next_image':
      e.preventDefault();
      onNextImage?.();
      break;
    case 'delete_selected':
      e.preventDefault();
      onDeleteSelected?.();
      break;
    case 'cancel_drawing':
      e.preventDefault();
      onCancelDrawing?.();
      break;
    case 'undo':
      e.preventDefault();
      onUndo?.();
      break;
    case 'redo':
      e.preventDefault();
      onRedo?.();
      break;
    case 'submit_annotation':
      e.preventDefault();
      // 提交标注逻辑
      break;
  }
};