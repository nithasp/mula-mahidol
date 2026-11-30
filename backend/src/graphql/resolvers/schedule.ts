import { timetableFilterSchema } from '../../schemas/section.schema';
import { scheduleService } from '../../services';
import { parse } from '../../utils/validation';
import { withoutNulls } from './args';

export const scheduleResolvers = {
  Query: {
    timetable: (_parent: unknown, args: { filter?: Record<string, unknown> | null }) =>
      scheduleService.timetable(parse(timetableFilterSchema, withoutNulls(args.filter))),
  },
};
