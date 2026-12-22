// /api/practice — Luyện tập của người đang đăng nhập: nhiệm vụ ngày, ôn tập, sổ câu sai, thách đấu.
import express from 'express';
import { requireUser } from '../lib/auth.js';
import { handle, limit } from '../lib/limits.js';
import {
  challengeQuiz, createChallenge, gradeMistakes, mistakeRound, playChallenge, playRound, practiceView, startGame,
} from '../services/practice.js';
import { finishJump, startJump } from '../services/jump.js';
import { finishAd, playView, startAd, stopAd, useTool, winGame } from '../services/play.js';
import { claimQuest, questView } from '../services/quests.js';
import { dressHero, heroes, openChest } from '../services/heroes.js';

const router = express.Router();
const langOf = (q) => (['en', 'zh'].includes(q) ? q : 'vi');
router.use(requireUser, (_req, res, next) => { res.set('Cache-Control', 'private, no-store'); next(); });

router.get('/', limit(60), handle((req) => practiceView(req.email)));
router.get('/quests', limit(60), handle((req) => questView(req.email)));
router.post('/quests/claim', limit(40), handle((req) => claimQuest(req.email, String(req.body?.id || ''))));
router.get('/mistakes', limit(30), handle((req) => mistakeRound(req.email, langOf(req.query.lang))));
router.post('/mistakes', limit(20), handle((req) => gradeMistakes(req.email, req.body?.answers)));
router.post('/challenges', limit(10), handle((req) => createChallenge(req.email, req.body?.code)));
router.get('/challenges/:id/quiz', limit(30), handle((req) => challengeQuiz(req.email, req.params.id, langOf(req.query.lang), req.query.v)));
router.post('/challenges/:id/round', limit(60), handle((req) => playRound(req.email, req.params.id, req.body?.k, req.body?.answer, langOf(req.body?.lang))));
router.get('/jump/:stepId', limit(12), handle((req) => startJump(req.email, req.params.stepId, langOf(req.query.lang))));
router.post('/jump', limit(12), handle((req) => finishJump(req.email, req.body?.answers)));
router.get('/heroes', limit(60), handle((req) => heroes(req.email)));
router.post('/heroes/chest', limit(30), handle((req) => openChest(req.email)));
router.post('/heroes/dress', limit(60), handle((req) => dressHero(req.email, String(req.body?.id || ''), req.body?.item === undefined ? undefined : String(req.body.item))));
router.get('/play', limit(60), handle((req) => playView(req.email)));
router.post('/play', limit(20), handle((req) => startGame(req.email, String(req.body?.game || ''), langOf(req.body?.lang))));
router.post('/play/win', limit(20), handle((req) => winGame(req.email, String(req.body?.game || ''), req.body?.stars)));
router.post('/tool', limit(60), handle((req) => useTool(req.email, String(req.body?.tool || ''))));
router.post('/ad', limit(20), handle((req) => (req.body?.done ? finishAd(req.email) : req.body?.stop ? stopAd(req.email) : startAd(req.email, req.body?.gem === true))));
router.post('/challenges/:id', limit(20), handle((req) => playChallenge(req.email, req.params.id, req.body?.answers)));

export default router;
