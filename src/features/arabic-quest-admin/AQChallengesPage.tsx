import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Trophy, Plus, Users, Calendar, Zap, ChevronDown, ChevronUp, Crown } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AppShell } from '../../components/layout/AppShell';
import { supabase } from '../../lib/supabase';
import toast from 'react-hot-toast';

const challengeSchema = z.object({
  title_zh: z.string().min(2),
  title_ar: z.string().min(2),
  description_zh: z.string().min(5),
  description_ar: z.string().min(5),
  start_date: z.string(),
  end_date: z.string(),
  xp_reward: z.number().min(1),
  challenge_type: z.enum(['lessons_count', 'xp_earned', 'accuracy']),
  target_value: z.number().min(1),
});
type ChallengeForm = z.infer<typeof challengeSchema>;

function CreateChallengeModal({ onClose, onSuccess }: { onClose: () => void; onSuccess: () => void }) {
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<ChallengeForm>({
    resolver: zodResolver(challengeSchema),
    defaultValues: { xp_reward: 200, challenge_type: 'lessons_count', target_value: 5 },
  });

  async function onSubmit(values: ChallengeForm) {
    const { error } = await supabase.from('weekly_challenges').insert({
      ...values,
      is_active: false,
    });
    if (error) { toast.error('创建失败：' + error.message); return; }
    toast.success('挑战创建成功！');
    onSuccess();
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4 overflow-y-auto py-8"
      style={{ backgroundColor: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(6px)' }}>
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-md card-dark p-6"
        style={{ borderColor: 'rgba(216,182,108,0.3)' }}
      >
        <h2 className="text-lg font-bold mb-5 text-white" style={{ fontFamily: '"Noto Serif SC", serif' }}>
          创建每周挑战
        </h2>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1.5" style={{ color: '#B8B8B8' }}>挑战标题（中文）</label>
            <input {...register('title_zh')} placeholder="例：本周阿语冲刺" className="input-dark w-full px-4 py-2.5 text-sm" />
            {errors.title_zh && <p className="text-xs mt-1" style={{ color: '#EF4444' }}>请填写标题</p>}
          </div>
          <div>
            <label className="block text-sm font-medium mb-1.5" style={{ color: '#B8B8B8' }}>挑战标题（阿拉伯语）</label>
            <input {...register('title_ar')} placeholder="تحدي الأسبوع" className="input-dark w-full px-4 py-2.5 text-sm" dir="rtl" />
            {errors.title_ar && <p className="text-xs mt-1" style={{ color: '#EF4444' }}>请填写阿语标题</p>}
          </div>
          <div>
            <label className="block text-sm font-medium mb-1.5" style={{ color: '#B8B8B8' }}>描述（中文）</label>
            <textarea {...register('description_zh')} rows={2} placeholder="挑战说明..." className="input-dark w-full px-4 py-2.5 text-sm resize-none" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1.5" style={{ color: '#B8B8B8' }}>描述（阿拉伯语）</label>
            <textarea {...register('description_ar')} rows={2} placeholder="وصف التحدي..." className="input-dark w-full px-4 py-2.5 text-sm resize-none" dir="rtl" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium mb-1.5" style={{ color: '#B8B8B8' }}>开始日期</label>
              <input {...register('start_date')} type="date" className="input-dark w-full px-4 py-2.5 text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5" style={{ color: '#B8B8B8' }}>结束日期</label>
              <input {...register('end_date')} type="date" className="input-dark w-full px-4 py-2.5 text-sm" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium mb-1.5" style={{ color: '#B8B8B8' }}>XP奖励</label>
              <input {...register('xp_reward', { valueAsNumber: true })} type="number" className="input-dark w-full px-4 py-2.5 text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5" style={{ color: '#B8B8B8' }}>目标数量</label>
              <input {...register('target_value', { valueAsNumber: true })} type="number" className="input-dark w-full px-4 py-2.5 text-sm" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1.5" style={{ color: '#B8B8B8' }}>挑战类型</label>
            <select {...register('challenge_type')} className="input-dark w-full px-4 py-2.5 text-sm">
              <option value="lessons_count">完成课程数量</option>
              <option value="xp_earned">赚取XP总量</option>
              <option value="accuracy">练习正确率</option>
            </select>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-ghost flex-1 py-2.5 text-sm">取消</button>
            <button type="submit" disabled={isSubmitting} className="btn-gold flex-1 py-2.5 text-sm disabled:opacity-50">
              {isSubmitting ? '创建中...' : '创建挑战'}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

function ChallengeCard({ challenge, onActivate, onDeclareWinner }: {
  challenge: any;
  onActivate: (id: string, active: boolean) => void;
  onDeclareWinner: (challengeId: string, studentId: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);

  const { data: participants = [] } = useQuery({
    queryKey: ['aq-challenge-participants', challenge.id],
    queryFn: async () => {
      const { data } = await supabase
        .from('challenge_participations')
        .select('*, profiles(full_name, student_category, xp_total)')
        .eq('challenge_id', challenge.id)
        .order('score', { ascending: false });
      return data ?? [];
    },
    enabled: expanded,
  });

  return (
    <div className="card-dark overflow-hidden mb-3">
      <button onClick={() => setExpanded(v => !v)} className="w-full flex items-center gap-3 p-4 text-left">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
          style={{ background: 'rgba(216,182,108,0.12)' }}>
          <Trophy className="h-5 w-5" style={{ color: '#D8B66C' }} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-white truncate">{challenge.title_zh}</p>
          <div className="flex items-center gap-3 mt-0.5">
            <span className="text-xs" style={{ color: '#777' }}>
              {challenge.start_date} → {challenge.end_date}
            </span>
            <span className="xp-badge">+{challenge.xp_reward} XP</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs px-2 py-0.5 rounded-full"
            style={{
              background: challenge.is_active ? 'rgba(34,197,94,0.1)' : 'rgba(119,119,119,0.1)',
              color: challenge.is_active ? '#4ade80' : '#777',
              border: `1px solid ${challenge.is_active ? 'rgba(34,197,94,0.25)' : 'rgba(119,119,119,0.2)'}`,
            }}>
            {challenge.is_active ? '进行中' : '未激活'}
          </span>
          {expanded ? <ChevronUp className="h-4 w-4" style={{ color: '#555' }} /> : <ChevronDown className="h-4 w-4" style={{ color: '#555' }} />}
        </div>
      </button>

      {expanded && (
        <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}
          className="px-4 pb-4" style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
          <div className="pt-4 space-y-3">
            <p className="text-sm" style={{ color: '#B8B8B8', fontFamily: '"Noto Serif SC", serif' }}>
              {challenge.description_zh}
            </p>

            {/* Participants leaderboard */}
            {participants.length > 0 && (
              <div>
                <p className="text-xs font-semibold mb-2" style={{ color: '#D8B66C' }}>
                  参与者排行 ({participants.length})
                </p>
                <div className="space-y-1.5">
                  {participants.slice(0, 5).map((p: any, i: number) => (
                    <div key={p.id} className="flex items-center gap-2 py-1">
                      <span className="w-5 text-xs text-center" style={{ color: i < 3 ? '#D8B66C' : '#555' }}>
                        {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`}
                      </span>
                      <span className="text-sm flex-1 text-white">{p.profiles?.full_name}</span>
                      <span className="text-xs font-bold" style={{ color: '#D8B66C' }}>{p.score} pts</span>
                      {i === 0 && !challenge.winner_id && (
                        <button
                          onClick={() => onDeclareWinner(challenge.id, p.student_id)}
                          className="text-xs px-2 py-0.5 rounded-lg flex items-center gap-1"
                          style={{ background: 'rgba(216,182,108,0.15)', color: '#D8B66C', border: '1px solid rgba(216,182,108,0.3)' }}
                        >
                          <Crown className="h-3 w-3" /> 宣布获胜
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="flex gap-2 pt-1">
              <button
                onClick={() => onActivate(challenge.id, !challenge.is_active)}
                className="flex-1 py-2 rounded-lg text-xs font-medium transition-colors"
                style={{
                  background: challenge.is_active ? 'rgba(239,68,68,0.1)' : 'rgba(34,197,94,0.1)',
                  color: challenge.is_active ? '#f87171' : '#4ade80',
                  border: `1px solid ${challenge.is_active ? 'rgba(239,68,68,0.25)' : 'rgba(34,197,94,0.25)'}`,
                }}
              >
                {challenge.is_active ? '停止挑战' : '激活挑战'}
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
}

export default function AQChallengesPage() {
  const queryClient = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);

  const { data: challenges = [], isLoading } = useQuery({
    queryKey: ['aq-admin-challenges'],
    queryFn: async () => {
      const { data } = await supabase
        .from('weekly_challenges')
        .select('*')
        .order('created_at', { ascending: false });
      return data ?? [];
    },
  });

  const activateMutation = useMutation({
    mutationFn: async ({ id, active }: { id: string; active: boolean }) => {
      if (active) {
        // Deactivate all first
        await supabase.from('weekly_challenges').update({ is_active: false }).neq('id', id);
      }
      await supabase.from('weekly_challenges').update({ is_active: active }).eq('id', id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['aq-admin-challenges'] });
      toast.success('挑战状态已更新');
    },
  });

  const winnerMutation = useMutation({
    mutationFn: async ({ challengeId, studentId }: { challengeId: string; studentId: string }) => {
      await supabase.from('weekly_challenges').update({
        winner_id: studentId,
        winner_announced_at: new Date().toISOString(),
      }).eq('id', challengeId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['aq-admin-challenges'] });
      toast.success('🏆 获胜者已宣布！');
    },
  });

  const active = challenges.filter((c: any) => c.is_active);
  const inactive = challenges.filter((c: any) => !c.is_active);

  return (
    <AppShell title="挑战管理">
      {showCreate && (
        <CreateChallengeModal
          onClose={() => setShowCreate(false)}
          onSuccess={() => queryClient.invalidateQueries({ queryKey: ['aq-admin-challenges'] })}
        />
      )}
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-white" style={{ fontFamily: '"Noto Serif SC", serif' }}>
            每周挑战管理
          </h1>
          <button onClick={() => setShowCreate(true)} className="btn-gold flex items-center gap-2 px-4 py-2 text-sm">
            <Plus className="h-4 w-4" /> 创建挑战
          </button>
        </div>

        {isLoading ? (
          <div className="space-y-2">{[1, 2].map(i => <div key={i} className="shimmer h-16 rounded-2xl" />)}</div>
        ) : (
          <>
            {active.length > 0 && (
              <div>
                <p className="text-xs font-semibold mb-2" style={{ color: '#4ade80' }}>● 进行中</p>
                {active.map((c: any) => (
                  <ChallengeCard key={c.id} challenge={c}
                    onActivate={(id, a) => activateMutation.mutate({ id, active: a })}
                    onDeclareWinner={(cId, sId) => winnerMutation.mutate({ challengeId: cId, studentId: sId })}
                  />
                ))}
              </div>
            )}
            {inactive.length > 0 && (
              <div>
                <p className="text-xs font-semibold mb-2" style={{ color: '#555' }}>未激活 / 已结束</p>
                {inactive.map((c: any) => (
                  <ChallengeCard key={c.id} challenge={c}
                    onActivate={(id, a) => activateMutation.mutate({ id, active: a })}
                    onDeclareWinner={(cId, sId) => winnerMutation.mutate({ challengeId: cId, studentId: sId })}
                  />
                ))}
              </div>
            )}
            {challenges.length === 0 && (
              <div className="text-center py-16">
                <Trophy className="h-10 w-10 mx-auto mb-3" style={{ color: '#333' }} />
                <p className="text-sm" style={{ color: '#555', fontFamily: '"Noto Serif SC", serif' }}>暂无挑战，点击创建</p>
              </div>
            )}
          </>
        )}
      </div>
    </AppShell>
  );
}
