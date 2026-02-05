import { Router } from 'express';
import RuleController from '../controllers/RuleController.js';

/**
 * @swagger
 * components:
 *   schemas:
 *     Rule:
 *       type: object
 *       required:
 *         - name
 *         - config
 *       properties:
 *         id:
 *           type: string
 *           format: uuid
 *           description: The auto-generated id of the rule
 *         name:
 *           type: string
 *           description: The name of the rule
 *         description:
 *           type: string
 *           description: Optional description of the rule
 *         config:
 *           type: object
 *           description: Rule logic configuration (criteria, groups, or conditions)
 *         isActive:
 *           type: boolean
 *           description: Whether the rule is currently active
 *         priority:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           description: Rule priority
 *         version:
 *           type: integer
 *         createdAt:
 *           type: string
 *           format: date-time
 *         updatedAt:
 *           type: string
 *           format: date-time
 */

/**
 * @swagger
 * tags:
 *   name: Rules
 *   description: Monitoring rules management
 */

const router = Router();

/**
 * @swagger
 * /rules:
 *   get:
 *     summary: Retrieves a list of all configured rules
 *     tags: [Rules]
 *     responses:
 *       200:
 *         description: The list of rules
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Rule'
 */
router.get('/', RuleController.getAll);

/**
 * @swagger
 * /rules:
 *   post:
 *     summary: Creates a new monitoring rule
 *     tags: [Rules]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - config
 *             properties:
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *               config:
 *                 type: object
 *               isActive:
 *                 type: boolean
 *               priority:
 *                 type: integer
 *     responses:
 *       201:
 *         description: The created rule
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Rule'
 */
router.post('/', RuleController.create);

/**
 * @swagger
 * /rules/{id}:
 *   get:
 *     summary: Retrieves details of a specific rule
 *     tags: [Rules]
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: string
 *         required: true
 *         description: The rule id
 *     responses:
 *       200:
 *         description: The rule details
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Rule'
 *       404:
 *         description: Rule not found
 */
router.get('/:id', RuleController.getOne);

/**
 * @swagger
 * /rules/{id}:
 *   put:
 *     summary: Completely updates a rule
 *     tags: [Rules]
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: string
 *         required: true
 *         description: The rule id
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Rule'
 *     responses:
 *       200:
 *         description: The updated rule
 *       404:
 *         description: Rule not found
 */
router.put('/:id', RuleController.update);

/**
 * @swagger
 * /rules/{id}:
 *   patch:
 *     summary: Partially updates a rule
 *     tags: [Rules]
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: string
 *         required: true
 *         description: The rule id
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *     responses:
 *       200:
 *         description: The updated rule
 *       404:
 *         description: Rule not found
 */
router.patch('/:id', RuleController.update);

/**
 * @swagger
 * /rules/{id}:
 *   delete:
 *     summary: Removes a rule
 *     tags: [Rules]
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: string
 *         required: true
 *         description: The rule id
 *     responses:
 *       204:
 *         description: No content
 *       404:
 *         description: Rule not found
 */
router.delete('/:id', RuleController.remove);

export default router;
