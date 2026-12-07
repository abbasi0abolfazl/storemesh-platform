import { SharedInternalTransferWorkflow } from './ui-core-workflows.js';

export class InternalTransferWorkflow extends SharedInternalTransferWorkflow {
  constructor({ runtime, scanner, role }) {
    super({
      request: (path, options) => runtime.request(path, options),
      getSessionId: () => runtime.session(() => {}, role),
      scanner,
      nextKey: () => runtime.key(),
    });
    this.runtime = runtime;
    this.role = role;
  }

  complete() {
    return this.assertComplete();
  }
}
