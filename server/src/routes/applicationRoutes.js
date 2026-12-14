const router = require('express').Router();
const ctrl = require('../controllers/applicationController');
const validate = require('../middleware/validate');
const { createRules, updateRules, idRules, listRules } = require('../validators/applicationValidators');

// NOTE: /stats must be declared before /:id, otherwise "stats" is treated as an id.
router.get('/', listRules, validate, ctrl.list);
router.get('/stats', ctrl.stats);
router.get('/:id', idRules, validate, ctrl.getOne);
router.post('/', createRules, validate, ctrl.create);
router.put('/:id', updateRules, validate, ctrl.update);
router.delete('/:id', idRules, validate, ctrl.remove);

module.exports = router;
