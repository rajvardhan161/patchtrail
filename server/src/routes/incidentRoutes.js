import { Router } from 'express';
import * as controller from '../controllers/incidentController.js';
import { validate } from '../middleware/validate.js';
import * as schemas from '../validation/incidentSchemas.js';

export const incidentRoutes = Router();

incidentRoutes.get('/', validate({ query: schemas.listIncidents }), controller.list);
incidentRoutes.post('/', validate({ body: schemas.createIncident }), controller.create);
// Must come before /:id, or "stats" would be read as an id.
incidentRoutes.get('/stats', controller.stats);
incidentRoutes.get('/:id', validate({ params: schemas.idParams }), controller.get);
incidentRoutes.patch(
  '/:id/status',
  validate({ params: schemas.idParams, body: schemas.changeStatus }),
  controller.changeStatus,
);
incidentRoutes.post(
  '/:id/notes',
  validate({ params: schemas.idParams, body: schemas.addNote }),
  controller.addNote,
);
incidentRoutes.delete('/:id', validate({ params: schemas.idParams }), controller.remove);
