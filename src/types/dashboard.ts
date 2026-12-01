export interface DashboardStats {
  totalUsers: number;
  totalRequests: number;
  totalActiveLines: number;
  totalOnlineBuses: number;
  requestHistory: RequestHistoryItem[];
  topLines: LineStats[];
  topStops: StopStats[];
  requestOutcomes: RequestOutcomes;
  requestSources: RequestSources;
}
export interface LineStats { id: string; name: string; requestCount: number; embarkedCount: number }
export interface StopStats { id: string; name: string; requestCount: number }
export interface RequestHistoryItem { date: string; requests: number; embarked: number }
export interface RequestOutcomes { cancelled: number; embarked: number; wrongLine: number; active: number; unknown: number; other: number }
export interface RequestSources { mobile: number; stop: number; unknown: number; other: number }
