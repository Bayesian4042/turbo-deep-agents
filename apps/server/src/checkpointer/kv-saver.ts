/**
 * Checkpoint saver using KeyValueStore interface.
 *
 * Allows using existing KeyValueStore implementations (Redis, etc.)
 * for checkpoint storage.
 */
import { Injectable } from '@nestjs/common';

@Injectable()
export class KvSaverService {}
