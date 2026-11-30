import { lookupService } from '../../services';

export const lookupResolvers = {
  Query: {
    lookups: () => lookupService.all(),
  },
};
