import { SharedInternalTransferWorkflow } from './ui-core-workflows.js';

export class InternalTransferWorkflow extends SharedInternalTransferWorkflow {
  constructor({ request, session, scanner, key }) {
    super({
      request,
      getSessionId: session,
      scanner,
      nextKey: key,
    });
    this.session = session;
    this.key = key;
  }
}
