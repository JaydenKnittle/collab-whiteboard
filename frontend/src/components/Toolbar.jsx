import { useState } from 'react';
import { SketchPicker } from 'react-color';

function Toolbar({ tool, setTool, color, setColor, lineWidth, setLineWidth, onAddSticky }) {
  const [showColorPicker, setShowColorPicker] = useState(false);

  const tools = [
    { id: 'pen', icon: '✏️', name: 'Pen' },
    { id: 'eraser', icon: '🧹', name: 'Eraser' },
    { id: 'sticky', icon: '📝', name: 'Sticky Note' },
  ];

  const handleColorChange = (newColor) => {
    setColor(newColor.hex);
  };

  return (
    <div className="bg-white dark:bg-neutral-900 border-b border-gray-200 dark:border-neutral-800 px-6 py-3">
      <div className="flex items-center gap-6">
        {/* Tools */}
        <div className="flex items-center gap-2">
          {tools.map((t) => (
            <button
              key={t.id}
              onClick={() => {
                if (t.id === 'sticky') {
                  onAddSticky();
                } else {
                  setTool(t.id);
                }
              }}
              className={`px-4 py-2 rounded-xl font-bold transition ${
                tool === t.id
                  ? 'bg-purple-500 text-white'
                  : 'bg-gray-100 dark:bg-neutral-800 text-black dark:text-white hover:bg-gray-200 dark:hover:bg-neutral-700'
              }`}
              title={t.name}
            >
              <span className="mr-2">{t.icon}</span>
              {t.name}
            </button>
          ))}
        </div>

        <div className="h-8 w-px bg-gray-200 dark:bg-neutral-800"></div>

        {/* Color Picker */}
        <div className="relative">
          <button
            onClick={() => setShowColorPicker(!showColorPicker)}
            className="flex items-center gap-2 px-4 py-2 bg-gray-100 dark:bg-neutral-800 rounded-xl hover:bg-gray-200 dark:hover:bg-neutral-700 transition"
          >
            <div
              className="w-8 h-8 rounded-full border-2 border-gray-300 dark:border-neutral-600 shadow-inner"
              style={{ backgroundColor: color }}
            ></div>
            <span className="text-sm font-bold text-black dark:text-white">Color</span>
            <svg 
              className={`w-4 h-4 text-black dark:text-white transition-transform ${showColorPicker ? 'rotate-180' : ''}`} 
              fill="currentColor" 
              viewBox="0 0 20 20"
            >
              <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
            </svg>
          </button>

          {showColorPicker && (
            <>
              {/* Backdrop */}
              <div 
                className="fixed inset-0 z-40" 
                onClick={() => setShowColorPicker(false)}
              ></div>
              
              {/* Color Picker */}
              <div className="absolute top-14 left-0 z-50 shadow-2xl">
                <SketchPicker
                  color={color}
                  onChange={handleColorChange}
                  disableAlpha={false}
                  presetColors={[
                    '#000000', '#FFFFFF', '#EF4444', '#F59E0B', '#EAB308',
                    '#10B981', '#3B82F6', '#8B5CF6', '#EC4899', '#06B6D4',
                  ]}
                />
              </div>
            </>
          )}
        </div>

        {/* Line Width */}
        <div className="flex items-center gap-3">
          <span className="text-sm font-bold text-black dark:text-white">Width:</span>
          <input
            type="range"
            min="1"
            max="50"
            value={lineWidth}
            onChange={(e) => setLineWidth(parseInt(e.target.value))}
            className="w-32 accent-purple-500"
          />
          <span className="text-sm font-bold text-black dark:text-white w-12">{lineWidth}px</span>
        </div>

        <div className="h-8 w-px bg-gray-200 dark:bg-neutral-800"></div>

        {/* Preview */}
        <div className="flex items-center gap-3">
          <span className="text-sm font-bold text-black dark:text-white">Preview:</span>
          <div className="w-32 h-12 bg-gray-100 dark:bg-neutral-800 rounded-lg flex items-center justify-center border-2 border-gray-200 dark:border-neutral-700">
            <div
              className="rounded-full transition-all"
              style={{
                width: `${Math.min(lineWidth, 40)}px`,
                height: `${Math.min(lineWidth, 40)}px`,
                backgroundColor: tool === 'eraser' ? '#cccccc' : color,
              }}
            ></div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Toolbar;