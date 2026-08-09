export class Mutex {
  private queue: Promise<void> = Promise.resolve();

  async lock<T>(task: () => Promise<T>): Promise<T> {
    const currentTask = this.queue.then(() => task());
    this.queue = currentTask.catch(() => {}).then(() => {});
    return currentTask;
  }
}
