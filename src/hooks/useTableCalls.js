import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { tableCallsService } from '@/services/tableCalls.service';
import { closeNotification } from '@/lib/push';

const TEAM_KEY = ['table-calls', 'team'];

/** Turno propio, quién está en turno y los llamados de las mesas. */
export function useTeamCalls() {
  return useQuery({
    queryKey: TEAM_KEY,
    queryFn: tableCallsService.getTeam,
    staleTime: 0,
    refetchOnWindowFocus: true,
    refetchInterval: (query) => (query.state.data?.on_duty ? 5000 : 60000),
  });
}

export function useSetOnDuty() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: tableCallsService.setOnDuty,
    onSettled: () => queryClient.invalidateQueries({ queryKey: TEAM_KEY }),
  });
}

/** "Voy". Si alguien se adelantó, el servidor responde quién. */
export function useTakeCall() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (call) => tableCallsService.take(call.id),
    onSuccess: (_, call) => closeNotification(call.tag),
    onSettled: () => queryClient.invalidateQueries({ queryKey: TEAM_KEY }),
  });
}
