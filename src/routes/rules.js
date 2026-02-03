import { Router } from 'express';
import RuleController from '../controllers/RuleController.js';

const router = Router();

router.post('/', RuleController.create);
router.get('/', RuleController.getAll);
router.get('/:id', RuleController.getOne);
router.put('/:id', RuleController.update);
router.patch('/:id', RuleController.update);
router.delete('/:id', RuleController.remove);

export default router;
