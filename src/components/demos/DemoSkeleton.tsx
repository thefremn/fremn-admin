"use client";

export function DemoSkeleton() {
  const rows = Array.from({ length: 6 });
  return (
    <div className="overflow-x-auto border-t border-hairline">
      <div className="min-w-[800px]">
        <div className="border-b border-hairline bg-canvas">
          <div className="grid grid-cols-12 p-4">
            <div className="col-span-4 h-[12px] bg-surface-toggle"></div>
            <div className="col-span-2 h-[12px] bg-surface-toggle"></div>
            <div className="col-span-2 h-[12px] bg-surface-toggle"></div>
            <div className="col-span-1 h-[12px] bg-surface-toggle"></div>
            <div className="col-span-1 h-[12px] bg-surface-toggle"></div>
            <div className="col-span-2 h-[12px] bg-surface-toggle"></div>
          </div>
        </div>
        <div className="divide-y divide-hairline bg-canvas">
          {rows.map((_, i) => (
            <div key={i} className="border-b border-hairline p-4">
              <div className="grid grid-cols-12 gap-4">
                <div className="col-span-4">
                  <div className="h-[10px] bg-surface-toggle mb-2 w-3/4"></div>
                  <div className="h-[10px] bg-surface-toggle w-1/2"></div>
                </div>
                <div className="col-span-2">
                  <div className="h-[10px] bg-surface-toggle"></div>
                </div>
                <div className="col-span-2">
                  <div className="h-[10px] bg-surface-toggle"></div>
                </div>
                <div className="col-span-1">
                  <div className="h-[10px] bg-surface-toggle w-full"></div>
                </div>
                <div className="col-span-1">
                  <div className="h-[10px] bg-surface-toggle w-full"></div>
                </div>
                <div className="col-span-2">
                  <div className="h-[10px] bg-surface-toggle w-3/4"></div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
