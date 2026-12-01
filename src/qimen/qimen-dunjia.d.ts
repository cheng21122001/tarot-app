// qimen-dunjia 没有自带类型，输出都是带中文键的对象，这里按 any 处理。
declare module 'qimen-dunjia' {
  export function generateChartByDatetime(datetime: string, options?: Record<string, string>): unknown;
  export function chartToObject(chart: unknown): Record<string, any>;
  export function detectPatterns(chart: Record<string, any>): any[];
  export function assessVigor(chart: Record<string, any>): any;
}
