import {
  Injectable,
  Logger,
  OnApplicationBootstrap,
  OnApplicationShutdown,
} from '@nestjs/common';
import { MediaCleanupService } from '@gitroom/nestjs-libraries/database/prisma/media/media.cleanup.service';

const HOUR = 60 * 60 * 1000;

// Removes the temporary videos every hour
@Injectable()
export class MediaCleanupRunner
  implements OnApplicationBootstrap, OnApplicationShutdown
{
  private readonly _logger = new Logger(MediaCleanupRunner.name);
  private timer?: NodeJS.Timeout;

  constructor(private _mediaCleanupService: MediaCleanupService) {}

  onApplicationBootstrap() {
    this.timer = setInterval(() => {
      this._mediaCleanupService
        .clean()
        .catch((err) => this._logger.error(`Media cleanup failed: ${err}`));
    }, HOUR);
    this.timer.unref();
  }

  onApplicationShutdown() {
    clearInterval(this.timer);
  }
}
