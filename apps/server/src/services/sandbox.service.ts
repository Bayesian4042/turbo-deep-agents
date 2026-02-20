/**
 * BaseSandbox: Abstract base class for sandbox backends.
 *
 * Implements all BackendProtocol methods using shell commands executed via execute().
 * Subclasses only need to implement execute() and id.
 *
 * This pattern allows creating sandbox backends for different environments
 * (local, Modal, Runloop, Daytona, etc.) by only implementing the command
 * execution layer.
 */

import { Injectable } from '@nestjs/common';

@Injectable()
export class SandboxService {}
