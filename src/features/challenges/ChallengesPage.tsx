import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Trophy, Zap, Users, Clock, ChevronRight, Crown } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { StudentShell } from '../../components/layout/StudentShell';
import { useAuthStore } from '../../store/authStore';
import { supabase } from '../../lib/supabase';
import toast from 'react-hot-toast';

function daysLeft(endDate: string) {
  const diff = new Date(endDate).getTime() - Date.now();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
}

export default function ChallengesPage() {
  const { user } = useAuthStore();
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<'current' | 'leaderboard'>('current');

  // Active challenge
  const { data: challenge } = useQuery({
    queryKey: ['aq-challenge-active'],
    queryFn: async () => {
      const { data } = await supabase
        .from('weekly_challenges')
        .select('*')
        .eq('is_active', true)
        .gte('end_date', new Date().toISOString().split('T')[0])
        .order('start_date', { ascending: false })
        .limit(1)
        .maybeSingle();
      return data;
    },
  });

  // User participation
  const { data: myParticipation } = useQuery({
    queryKey: ['aq-my-challenge', user?.id, challenge?.id],
    queryFn: async () => {
      if (!user?.id || !challenge?.id) return null;
      const { data } = await supabase
        .from('challenge_participations')
        .select('*')
        .eq('challenge_id', challenge.id)
        .eq('student_id', user.id)
        .maybeSingle();
      return data;
    },
    enabled: !!user?.id && !!challenge?.id,
  });

  // Leaderboard
  const { data: leaderboard = [] } = useQuery({
    queryKey: ['aq-leaderboard', challenge?.id],
    queryFn: async () => {
      if (!challenge?.id) return [];
      const { data } = await supabase
        .from('challenge_participations')
        .select(`
          *,
          profiles (full_name, avatar_url, student_category)
        `)
        .eq('challenge_id', challenge.id)
        .order('score', { ascending: false })
        .limit(20);
      return data ?? [];
    },
    enabled: !!challenge?.id,
  });

  const joinMutation = useMutation({
    mutationFn: async () => {
      if (!user?.id || !challenge?.id) return;
      await supabase.from('challenge_participations').upsert({
        challenge_id: challenge.id,
        student_id: user.id,
        score: 0,
      }, { onConflict: 'challenge_id,student_id' });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['aq-my-challenge'] });
      queryClient.invalidateQueries({ queryKey: ['aq-leaderboard'] });
      toast.success(t('challenges.joined', '成功加入挑战！'));
    },
    onError: () => toast.error(t('challenges.join_error', '加入挑战失败')),
  });

  const myRank = leaderboard.findIndex((p: any) => p.student_id === user?.id) + 1;
  const myScore = myParticipation?.score ?? 0;

  return (
    <StudentShell>
      <div className="px-4 py-5 space-y-5 pb-4">
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
          <h1
            className="text-xl font-bold"
            style={{ color: '#FFFFFF', fontFamily: '"Noto Serif SC", serif' }}
          >
            {t('challenges.title', '每周挑战')}
          </h1>
          <p className="text-sm mt-0.5" style={{ color: '#777' }}>
            {t('challenges.subtitle', '挑战自我，赢取奖励')}
          </p>
        </motion.div>

        {/* No challenge */}
        {!challenge && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="card-dark p-10 text-center"
          >
            <Trophy className="h-10 w-10 mx-auto mb-3" style={{ color: '#333' }} />
            <p className="text-sm" style={{ color: '#555', fontFamily: '"Noto Serif SC", serif' }}>
              {t('challenges.no_active', '暂无进行中的挑战')}
            </p>
            <p className="text-xs mt-1" style={{ color: '#444' }}>
              {t('challenges.check_back', '请稍后查看')}
            </p>
          </motion.div>
        )}

        {challenge && (
          <>
            {/* Challenge card */}
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.1 }}
              className="card-dark p-5"
              style={{
                background: 'linear-gradient(135deg, #1f2123 0%, #292B2D 100%)',
                borderColor: 'rgba(216,182,108,0.3)',
              }}
            >
              <div className="flex items-start gap-3 mb-4">
                <div
                  className="w-11 h-11 rounded-2xl flex items-center justify-center flex-shrink-0"
                  style={{ background: 'rgba(216,182,108,0.15)' }}
                >
                  <Trophy className="h-5 w-5" style={{ color: '#D8B66C' }} />
                </div>
                <div className="flex-1">
                  <p
                    className="font-bold text-base"
                    style={{ color: '#FFFFFF', fontFamily: '"Noto Serif SC", serif' }}
                  >
                    {challenge.title_zh}
                  </p>
                  <p className="text-sm mt-1 leading-relaxed" style={{ color: '#B8B8B8', fontFamily: '"Noto Serif SC", serif' }}>
                    {challenge.description_zh}
                  </p>
                </div>
              </div>

              {/* Stats row */}
              <div className="grid grid-cols-3 gap-3 mb-4">
                <div
                  className="p-3 rounded-xl text-center"
                  style={{ background: 'rgba(216,182,108,0.08)', border: '1px solid rgba(216,182,108,0.15)' }}
                >
                  <Zap className="h-4 w-4 mx-auto mb-1" style={{ color: '#D8B66C' }} />
                  <p className="text-sm font-bold" style={{ color: '#D8B66C' }}>
                    +{challenge.xp_reward}
                  </p>
                  <p className="text-xs" style={{ color: '#555' }}>XP {t('challenges.reward', '奖励')}</p>
                </div>
                <div
                  className="p-3 rounded-xl text-center"
                  style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}
                >
                  <Clock className="h-4 w-4 mx-auto mb-1" style={{ color: '#777' }} />
                  <p className="text-sm font-bold text-white">{daysLeft(challenge.end_date)}</p>
                  <p className="text-xs" style={{ color: '#555' }}>{t('challenges.days_left', '天结束')}</p>
                </div>
                <div
                  className="p-3 rounded-xl text-center"
                  style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}
                >
                  <Users className="h-4 w-4 mx-auto mb-1" style={{ color: '#777' }} />
                  <p className="text-sm font-bold text-white">{leaderboard.length}</p>
                  <p className="text-xs" style={{ color: '#555' }}>{t('challenges.participants', '参与者')}</p>
                </div>
              </div>

              {/* My score (if joined) */}
              {myParticipation && (
                <div
                  className="flex items-center justify-between p-3 rounded-xl mb-3"
                  style={{ background: 'rgba(216,182,108,0.1)', border: '1px solid rgba(216,182,108,0.2)' }}
                >
                  <div className="flex items-center gap-2">
                    <Crown className="h-4 w-4" style={{ color: '#D8B66C' }} />
                    <span className="text-sm" style={{ color: '#D8B66C', fontFamily: '"Noto Serif SC", serif' }}>
                      {t('challenges.my_rank', '我的排名')} #{myRank > 0 ? myRank : '—'}
                    </span>
                  </div>
                  <span className="font-bold text-sm" style={{ color: '#D8B66C' }}>
                    {myScore} {t('challenges.points', '积分')}
                  </span>
                </div>
              )}

              {/* Join button */}
              {!myParticipation ? (
                <button
                  onClick={() => joinMutation.mutate()}
                  disabled={joinMutation.isPending}
                  className="btn-gold w-full py-3 text-sm"
                >
                  {joinMutation.isPending
                    ? t('common.loading', '加入中...')
                    : t('challenges.participate', '参加挑战')}
                </button>
              ) : (
                <div
                  className="flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm"
                  style={{ background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.2)', color: '#4ade80' }}
                >
                  <span>✓</span>
                  <span style={{ fontFamily: '"Noto Serif SC", serif' }}>
                    {t('challenges.already_joined', '已参加 · 继续学习赚取积分！')}
                  </span>
                </div>
              )}
            </motion.div>

            {/* Tab selector */}
            <div
              className="flex rounded-xl overflow-hidden"
              style={{ background: '#1a1c1e', border: '1px solid rgba(216,182,108,0.1)' }}
            >
              {(['current', 'leaderboard'] as const).map((t_) => (
                <button
                  key={t_}
                  onClick={() => setTab(t_)}
                  className="flex-1 py-2.5 text-sm font-medium transition-all"
                  style={{
                    backgroundColor: tab === t_ ? 'rgba(216,182,108,0.15)' : 'transparent',
                    color: tab === t_ ? '#D8B66C' : '#777',
                    borderRadius: '10px',
                    fontFamily: '"Noto Serif SC", serif',
                  }}
                >
                  {t_ === 'current'
                    ? t('challenges.details', '挑战详情')
                    : t('challenges.leaderboard', '排行榜')}
                </button>
              ))}
            </div>

            {/* Leaderboard */}
            {tab === 'leaderboard' && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="space-y-2"
              >
                {leaderboard.length === 0 ? (
                  <div className="text-center py-8">
                    <p className="text-sm" style={{ color: '#555', fontFamily: '"Noto Serif SC", serif' }}>
                      {t('challenges.no_participants', '暂无参与者')}
                    </p>
                  </div>
                ) : (
                  leaderboard.map((p: any, i: number) => {
                    const isMe = p.student_id === user?.id;
                    const medals = ['🥇', '🥈', '🥉'];
                    return (
                      <motion.div
                        key={p.id}
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.04 }}
                        className="flex items-center gap-3 p-3 rounded-xl"
                        style={{
                          background: isMe
                            ? 'rgba(216,182,108,0.1)'
                            : 'rgba(255,255,255,0.03)',
                          border: `1px solid ${isMe ? 'rgba(216,182,108,0.3)' : 'rgba(255,255,255,0.06)'}`,
                        }}
                      >
                        <div className="w-7 text-center">
                          {i < 3 ? (
                            <span className="text-lg">{medals[i]}</span>
                          ) : (
                            <span className="text-sm font-bold" style={{ color: '#555' }}>
                              #{i + 1}
                            </span>
                          )}
                        </div>
                        <div
                          className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0"
                          style={{
                            background: isMe ? 'rgba(216,182,108,0.25)' : 'rgba(255,255,255,0.08)',
                            color: isMe ? '#D8B66C' : '#777',
                          }}
                        >
                          {p.profiles?.full_name?.[0] ?? '?'}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate" style={{ color: isMe ? '#D8B66C' : '#FFFFFF' }}>
                            {p.profiles?.full_name ?? '未知学员'}
                            {isMe && (
                              <span className="ml-1 text-xs" style={{ color: '#D8B66C' }}>
                                ({t('challenges.me', '我')})
                              </span>
                            )}
                          </p>
                          {p.profiles?.student_category === 'bayan_center' && (
                            <span className="text-xs" style={{ color: '#777' }}>🎓 百言学员</span>
                          )}
                        </div>
                        <span className="font-bold text-sm" style={{ color: isMe ? '#D8B66C' : '#FFFFFF' }}>
                          {p.score}
                        </span>
                      </motion.div>
                    );
                  })
                )}
              </motion.div>
            )}

            {/* Challenge details tab */}
            {tab === 'current' && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="card-dark p-4 space-y-3"
              >
                <p className="text-sm font-semibold" style={{ color: '#D8B66C', fontFamily: '"Noto Serif SC", serif' }}>
                  {t('challenges.how_to_win', '如何赢得挑战？')}
                </p>
                <div className="space-y-2">
                  {[
                    { emoji: '📖', text: t('challenges.tip1', '完成更多课程获得积分') },
                    { emoji: '🔥', text: t('challenges.tip2', '保持每日学习连击加分') },
                    { emoji: '🏆', text: t('challenges.tip3', '排名第一赢取丰厚XP奖励') },
                  ].map(({ emoji, text }) => (
                    <div key={text} className="flex items-start gap-2">
                      <span className="text-base">{emoji}</span>
                      <p className="text-sm" style={{ color: '#B8B8B8', fontFamily: '"Noto Serif SC", serif' }}>
                        {text}
                      </p>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </>
        )}
      </div>
    </StudentShell>
  );
}
