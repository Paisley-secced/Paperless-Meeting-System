import React, { useState, useCallback, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { appAPI, type FileItem } from '../../services/api';

interface AnnotationPath {
  id: number;
  type: 'highlighter' | 'handwrite';
  points: { x: number; y: number }[];
  color: string;
  width: number;
  opacity: number;
}

const API_BASE = 'http://192.168.0.60:18080';

const AppFileReader: React.FC = () => {
  const navigate = useNavigate();
  const { fileId } = useParams<{ fileId: string }>();

  // ========== 文件状态 ==========
  const [loading, setLoading] = useState(true);
  const [file, setFile] = useState<FileItem | null>(null);
  const [fileContent, setFileContent] = useState<string>('');
  const [annotations, setAnnotations] = useState<any[]>([]);

  // ========== 工具状态 ==========
  const [activeTool, setActiveTool] = useState<string | null>(null);
  const [allowScreenSharing, setAllowScreenSharing] = useState(false);

  // ========== Canvas 相关 ==========
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [currentPath, setCurrentPath] = useState<{ x: number; y: number }[]>([]);
  const [paths, setPaths] = useState<AnnotationPath[]>([]);
  const [canvasReady, setCanvasReady] = useState(false);

  // ========== 使用 ref 保存最新 paths ==========
  const pathsRef = useRef<AnnotationPath[]>([]);

  const setPathsAndRef = useCallback((newPaths: AnnotationPath[] | ((prev: AnnotationPath[]) => AnnotationPath[])) => {
    setPaths(prev => {
      const result = typeof newPaths === 'function' ? newPaths(prev) : newPaths;
      pathsRef.current = result;
      return result;
    });
  }, []);

  // ========== 工具配置 ==========
  const toolConfig = {
    highlighter: { color: 'rgba(255, 251, 0, 0.6)', width: 18, opacity: 0.6 },
    handwrite: { color: '#EF4444', width: 3, opacity: 1 },
  };

  // ========== useEffect ==========
  useEffect(() => {
    if (fileId) {
      loadFileDetail(parseInt(fileId));
    }
  }, [fileId]);

  useEffect(() => {
  try {
    const userInfoStr = localStorage.getItem('userInfo');
    if (userInfoStr) {
      const userInfo = JSON.parse(userInfoStr);
      setAllowScreenSharing(userInfo.allow_screen_sharing === 1 || userInfo.allow_screen_sharing === true);
    }
  } catch (e) {
    console.error('读取用户信息失败:', e);
  }
 }, []);

  useEffect(() => {
    if (loading) return;
    const timer = setTimeout(() => {
      initCanvas();
      loadSavedAnnotations();
    }, 300);
    return () => clearTimeout(timer);
  }, [loading]);

  // ========== 加载文件详情 ==========
  const loadFileDetail = async (id: number) => {
    try {
      setLoading(true);
      const [fileData, annData] = await Promise.all([
        appAPI.getFileDetail(id),
        appAPI.getFileAnnotations(id),
      ]);

      if (!fileData.name && fileData.file_path) {
        const pathParts = fileData.file_path.split(/[\\/]/);
        fileData.name = pathParts[pathParts.length - 1] || '';
      }
      if (!fileData.name && fileData.original_name) {
        fileData.name = fileData.original_name;
      }

      setFile(fileData);
      setAnnotations(annData || []);

      const fileName = fileData.name || '';
      const ext = fileName.split('.').pop()?.toLowerCase() || '';
      if (['txt', 'md', 'json', 'xml', 'html', 'css', 'js', 'ts'].includes(ext)) {
        try {
          const response = await fetch(`${API_BASE}/uploads/${encodeURIComponent(fileName)}`);
          const text = await response.text();
          setFileContent(text);
        } catch (e) {
          console.error('加载文本内容失败:', e);
          setFileContent('（无法加载文件内容）');
        }
      } else if (['pdf'].includes(ext)) {
        setFileContent('pdf');
      } else {
        setFileContent('office');
      }
    } catch (err) {
      console.error('加载文件失败:', err);
    } finally {
      setLoading(false);
    }
  };

  // ========== 工具切换 ==========
  const handleToolToggle = useCallback((toolId: string) => {
    setActiveTool(prev => prev === toolId ? null : toolId);
  }, []);

  // ========== 保存批注（手动保存，实际已自动保存） ==========
  const handleSave = () => {
    // 批注已在绘制时自动保存，此按钮仅提供用户反馈
    alert('批注已保存');
  };

  // ========== Canvas 初始化 ==========
  const initCanvas = () => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const rect = container.getBoundingClientRect();
    canvas.width = rect.width;
    canvas.height = rect.height;
    canvas.style.width = `${rect.width}px`;
    canvas.style.height = `${rect.height}px`;

    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
    }
    setCanvasReady(true);
  };

  // ========== 加载已保存的批注 ==========
  const loadSavedAnnotations = async () => {
    if (!fileId) return;
    try {
      const annData = await appAPI.getFileAnnotations(parseInt(fileId));
      setAnnotations(annData || []);

      const loadedPaths: AnnotationPath[] = [];
      (annData || []).forEach((ann: any) => {
        if (ann.type === 'highlighter' || ann.type === 'handwrite') {
          try {
            const points = JSON.parse(ann.position_data || '[]');
            if (points.length > 0) {
              const config = toolConfig[ann.type as keyof typeof toolConfig];
              loadedPaths.push({
                id: ann.id,
                type: ann.type,
                points,
                color: config?.color || (ann.type === 'highlighter' ? 'rgba(255, 255, 0, 0.4)' : '#EF4444'),
                width: config?.width || (ann.type === 'highlighter' ? 18 : 3),
                opacity: config?.opacity || (ann.type === 'highlighter' ? 0.4 : 1),
              });
            }
          } catch (e) {
            console.error('解析批注数据失败:', e);
          }
        }
      });
      setPathsAndRef(loadedPaths);
      setTimeout(() => renderPaths(loadedPaths), 100);
    } catch (err) {
      console.error('加载批注失败:', err);
    }
  };

  // ========== 渲染所有批注到 Canvas ==========
  const renderPaths = useCallback((pathList: AnnotationPath[]) => {
    const canvas = canvasRef.current;
    if (!canvas || !canvasReady) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    pathList.forEach((path) => {
      if (path.points.length < 2) return;
      ctx.beginPath();
      ctx.moveTo(path.points[0].x, path.points[0].y);
      for (let i = 1; i < path.points.length; i++) {
        ctx.lineTo(path.points[i].x, path.points[i].y);
      }
      ctx.strokeStyle = path.color;
      ctx.lineWidth = path.width;
      ctx.globalAlpha = path.opacity || 1;
      ctx.stroke();
      ctx.globalAlpha = 1;
    });
  }, [canvasReady]);

  // ========== 绘制当前路径到 Canvas ==========
  const drawCurrentPath = useCallback((path: { x: number; y: number }[]) => {
    const canvas = canvasRef.current;
    if (!canvas || !canvasReady) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    renderPaths(pathsRef.current);

    if (path.length < 2) return;
    const tool = activeTool as keyof typeof toolConfig;
    const config = toolConfig[tool] || toolConfig.handwrite;

    ctx.beginPath();
    ctx.moveTo(path[0].x, path[0].y);
    for (let i = 1; i < path.length; i++) {
      ctx.lineTo(path[i].x, path[i].y);
    }
    ctx.strokeStyle = config.color;
    ctx.lineWidth = config.width;
    ctx.globalAlpha = config.opacity || 1;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }, [canvasReady, activeTool, renderPaths]);

  // ========== 获取 Canvas 坐标 ==========
  const getCanvasCoords = (e: React.MouseEvent | React.TouchEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };

    const rect = canvas.getBoundingClientRect();
    let clientX, clientY;

    if ('touches' in e) {
      const touch = e.touches[0];
      if (!touch) return { x: 0, y: 0 };
      clientX = touch.clientX;
      clientY = touch.clientY;
      e.preventDefault();
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }

    return {
      x: clientX - rect.left,
      y: clientY - rect.top,
    };
  };

  // ========== 绘制事件处理 ==========
  const handlePointerDown = (e: React.MouseEvent | React.TouchEvent) => {
    if (!activeTool || activeTool === 'eraser') return;
    if (!canvasReady) return;

    const coords = getCanvasCoords(e);
    setIsDrawing(true);
    setCurrentPath([coords]);
  };

  const handlePointerMove = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing || !activeTool || activeTool === 'eraser') return;
    if (!canvasReady) return;

    const coords = getCanvasCoords(e);
    setCurrentPath((prev) => {
      const newPath = [...prev, coords];
      drawCurrentPath(newPath);
      return newPath;
    });
  };

  const handlePointerUp = async (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing || !activeTool || activeTool === 'eraser') return;
    if (!canvasReady || !file) {
      setIsDrawing(false);
      return;
    }

    setIsDrawing(false);

    if (currentPath.length < 3) {
      setCurrentPath([]);
      return;
    }

    const tool = activeTool as keyof typeof toolConfig;
    const config = toolConfig[tool] || toolConfig.handwrite;

    try {
      const positionData = JSON.stringify(currentPath);
      await appAPI.addFileAnnotation(file.id, {
        type: tool,
        content: '',
        page: 1,
        position_data: positionData,
      });

      const newPath: AnnotationPath = {
        id: Date.now(),
        type: tool,
        points: [...currentPath],
        color: config.color,
        width: config.width,
        opacity: config.opacity || 1,
      };

      setPathsAndRef((prevPaths) => {
        const updatedPaths = [...prevPaths, newPath];
        renderPaths(updatedPaths);
        return updatedPaths;
      });

      await loadSavedAnnotations();

      const annData = await appAPI.getFileAnnotations(file.id);
      setAnnotations(annData || []);
    } catch (err) {
      console.error('保存批注失败:', err);
    }

    setCurrentPath([]);
  };

  // ========== 橡皮擦功能 ==========
  const handleEraserClick = useCallback(async (e: React.MouseEvent | React.TouchEvent) => {
    if (activeTool !== 'eraser' || !file) return;

    const coords = getCanvasCoords(e);
    const canvas = canvasRef.current;
    if (!canvas) return;

    const currentPaths = pathsRef.current;

    let closestPath: AnnotationPath | null = null;
    let closestDist = 30;

    for (const path of currentPaths) {
      for (const point of path.points) {
        const dx = point.x - coords.x;
        const dy = point.y - coords.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < closestDist) {
          closestDist = dist;
          closestPath = path;
        }
      }
    }

    if (closestPath) {
      try {
        if (appAPI.removeFileAnnotation) {
          await appAPI.removeFileAnnotation(closestPath.id);
          console.log('✅ 批注已删除:', closestPath.id);
        } else {
          console.warn('⚠️ appAPI.removeFileAnnotation 未实现');
        }

        setPathsAndRef((prevPaths) => {
          const updatedPaths = prevPaths.filter(p => p.id !== closestPath!.id);
          renderPaths(updatedPaths);
          return updatedPaths;
        });
        setAnnotations((prev) => prev.filter((a: any) => a.id !== closestPath!.id));
        await loadSavedAnnotations();
      } catch (err) {
        console.error('❌ 删除批注失败:', err);
        setPathsAndRef((prevPaths) => {
          const updatedPaths = prevPaths.filter(p => p.id !== closestPath!.id);
          renderPaths(updatedPaths);
          return updatedPaths;
        });
      }
    } else {
      console.log('🔍 没有找到附近的批注');
    }
  }, [activeTool, file]);

  // ========== 包装事件处理器 ==========
  const handlePointerDownWrapper = (e: React.MouseEvent | React.TouchEvent) => {
    if (activeTool === 'eraser') {
      handleEraserClick(e);
    } else {
      handlePointerDown(e);
    }
  };

  const handlePointerMoveWrapper = (e: React.MouseEvent | React.TouchEvent) => {
    if (activeTool === 'eraser') return;
    handlePointerMove(e);
  };

  const handlePointerUpWrapper = (e: React.MouseEvent | React.TouchEvent) => {
    if (activeTool === 'eraser') return;
    handlePointerUp(e);
  };

  // ========== 窗口大小变化重新计算 Canvas ==========
  useEffect(() => {
    const handleResize = () => {
      if (canvasReady) {
        initCanvas();
        renderPaths(pathsRef.current);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [canvasReady, renderPaths]);

  // ========== 获取文件名 ==========
  const getFileName = (): string => {
    if (!file) return '';
    if (file.name) return file.name;
    if (file.file_path) {
      const parts = file.file_path.split(/[\\/]/);
      return parts[parts.length - 1] || '';
    }
    return file.original_name || '';
  };

  // ========== 渲染文件内容 ==========
  const renderFileContent = () => {
    const fileName = getFileName();
    const ext = fileName.split('.').pop()?.toLowerCase() || '';

    if (['txt', 'md', 'json', 'xml', 'html', 'css', 'js', 'ts'].includes(ext)) {
      return (
        <div ref={containerRef} style={{ position: 'relative', width: '100%', minHeight: '300px' }}>
          <pre style={{
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-word',
            fontFamily: 'monospace',
            fontSize: '14px',
            lineHeight: '1.8',
            color: 'var(--color-foreground)',
            background: '#FFFFFF',
            padding: '16px',
            margin: 0,
            minHeight: '300px',
            position: 'relative',
            zIndex: 1,
            pointerEvents: 'none',
          }}>
            {fileContent || '（文件内容为空）'}
          </pre>
          <canvas
            ref={canvasRef}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: '100%',
              height: '100%',
              pointerEvents: activeTool ? 'auto' : 'none',
              zIndex: 10,
              cursor: activeTool === 'eraser' ? 'default' : activeTool ? 'crosshair' : 'default',
            }}
            onMouseDown={handlePointerDownWrapper}
            onMouseMove={handlePointerMoveWrapper}
            onMouseUp={handlePointerUpWrapper}
            onMouseLeave={() => { if (isDrawing) setIsDrawing(false); }}
            onTouchStart={handlePointerDownWrapper}
            onTouchMove={handlePointerMoveWrapper}
            onTouchEnd={handlePointerUpWrapper}
          />
        </div>
      );
    }

    if (ext === 'pdf') {
      return (
        <div ref={containerRef} style={{ position: 'relative', width: '100%', height: '600px' }}>
          <iframe
            src={`${API_BASE}/uploads/${encodeURIComponent(fileName)}`}
            style={{
              width: '100%',
              height: '100%',
              border: 'none',
              borderRadius: '8px',
              position: 'relative',
              zIndex: 1,
            }}
            title={fileName}
          />
          <canvas
            ref={canvasRef}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: '100%',
              height: '100%',
              pointerEvents: activeTool ? 'auto' : 'none',
              zIndex: 10,
              cursor: activeTool === 'eraser' ? 'default' : activeTool ? 'crosshair' : 'default',
            }}
            onMouseDown={handlePointerDownWrapper}
            onMouseMove={handlePointerMoveWrapper}
            onMouseUp={handlePointerUpWrapper}
            onMouseLeave={() => { if (isDrawing) setIsDrawing(false); }}
            onTouchStart={handlePointerDownWrapper}
            onTouchMove={handlePointerMoveWrapper}
            onTouchEnd={handlePointerUpWrapper}
          />
        </div>
      );
    }

    return (
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '60px 20px',
        gap: '20px',
        minHeight: '300px',
        color: 'var(--color-secondary)',
      }}>
        <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
          <polyline points="14 2 14 8 20 8"/>
          <line x1="16" y1="13" x2="8" y2="13"/>
          <line x1="16" y1="17" x2="8" y2="17"/>
        </svg>
        <div style={{ fontSize: '16px', fontWeight: 600 }}>
          {file?.original_name || fileName}
        </div>
        <div style={{ fontSize: '14px', textAlign: 'center' }}>
          此文件格式暂不支持在线预览和批注，请下载后使用本地软件打开。
        </div>
        <a
          href={`${API_BASE}/uploads/${encodeURIComponent(fileName)}`}
          download
          style={{
            padding: '10px 32px',
            background: 'var(--color-accent)',
            color: '#FFFFFF',
            border: 'none',
            borderRadius: '8px',
            fontSize: '14px',
            fontWeight: 600,
            cursor: 'pointer',
            textDecoration: 'none',
          }}
        >
          下载文件
        </a>
      </div>
    );
  };

  // ========== 加载状态 ==========
  if (loading) {
    return <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#FFFFFF' }}>
      <div style={{ color: 'var(--color-secondary)', fontSize: '14px' }}>加载中...</div>
    </div>;
  }

  const displayName = file?.original_name || file?.name || '文档';
  const fileSize = file?.size ? (file.size + 'B') : '';

  // ========== 主渲染 ==========
  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      background: '#FFFFFF',
      color: 'var(--color-foreground)',
    }}>
      {/* ===== 顶部导航栏 ===== */}
      <div style={{
        height: '56px',
        background: 'var(--color-primary)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 16px',
        flexShrink: 0,
      }}>
        {/* 左侧：关闭 + 保存 + 发起同屏 */}
        <div style={{ display: 'flex', gap: '16px' }}>
          <button
            onClick={() => navigate('/app/home', { state: { returnToMeeting: true } })}
            style={{
              color: '#FFFFFF',
              background: 'transparent',
              border: 'none',
              fontSize: '14px',
              fontWeight: 600,
              cursor: 'pointer',
              padding: '4px 8px',
              borderRadius: '4px',
            }}
          >
            关闭
          </button>
          <button
            onClick={handleSave}
            style={{
              color: '#FFFFFF',
              background: 'transparent',
              border: 'none',
              fontSize: '14px',
              fontWeight: 600,
              cursor: 'pointer',
              padding: '4px 8px',
              borderRadius: '4px',
            }}
          >
            保存
          </button>
          {allowScreenSharing && (
    <button
    onClick={() => alert('发起同屏功能待开发')}
    style={{
      color: '#FFFFFF',
      background: 'transparent',
      border: 'none',
      fontSize: '14px',
      fontWeight: 600,
      cursor: 'pointer',
      padding: '4px 8px',
      borderRadius: '4px',
    }}
  >
    发起同屏
  </button>
)}
        </div>

        {/* 右侧：勾画、高亮、擦除 */}
        <div style={{ display: 'flex', gap: '16px' }}>
          <button
            onClick={() => handleToolToggle('handwrite')}
            style={{
              color: activeTool === 'handwrite' ? '#60A5FA' : '#FFFFFF',
              background: 'transparent',
              border: 'none',
              fontSize: '14px',
              fontWeight: activeTool === 'handwrite' ? 700 : 500,
              cursor: 'pointer',
              padding: '4px 8px',
              borderRadius: '4px',
            }}
          >
            勾画
          </button>
          <button
            onClick={() => handleToolToggle('highlighter')}
            style={{
              color: activeTool === 'highlighter' ? '#FBBF24' : '#FFFFFF',
              background: 'transparent',
              border: 'none',
              fontSize: '14px',
              fontWeight: activeTool === 'highlighter' ? 700 : 500,
              cursor: 'pointer',
              padding: '4px 8px',
              borderRadius: '4px',
            }}
          >
            高亮
          </button>
          <button
            onClick={() => handleToolToggle('eraser')}
            style={{
              color: activeTool === 'eraser' ? '#F87171' : '#FFFFFF',
              background: 'transparent',
              border: 'none',
              fontSize: '14px',
              fontWeight: activeTool === 'eraser' ? 700 : 500,
              cursor: 'pointer',
              padding: '4px 8px',
              borderRadius: '4px',
            }}
          >
            擦除
          </button>
        </div>
      </div>

      {/* ===== 文件预览内容区域 ===== */}
      <div
        style={{
          flex: 1,
          overflow: activeTool ? 'hidden' : 'auto',  // 修改这里
          padding: 'clamp(16px, 3vw, 40px)',
          position: 'relative',
          background: '#FFFFFF',
        }}
      >
        <div style={{
          maxWidth: '100%',
          margin: '0 auto',
        }}>
          {renderFileContent()}
        </div>
      </div>
    </div>
  );
};

export default AppFileReader;