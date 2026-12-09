import { casesApi } from '../api';

/** @deprecated Prefer `import { casesApi } from '../api'`. */
export const caseService = {
  nextId: casesApi.nextId,
  get: casesApi.get,
  list: (paramsOrSignal = {}, optionalSignal) => {
    const signal = paramsOrSignal?.aborted !== undefined ? paramsOrSignal : optionalSignal;
    const params = paramsOrSignal?.aborted !== undefined ? {} : paramsOrSignal;
    return casesApi.list(params, signal);
  },
  reviewers: casesApi.reviewers,
  assignReviewer: casesApi.assignReviewer,
  updateStatus: casesApi.updateStatus,
};
