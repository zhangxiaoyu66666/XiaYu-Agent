export function boundedXiapackCommandResult(result: any): any;
export function createXiapackCommandBridge({ identity, send }: {
    identity: any;
    send: any;
}): {
    register: (commandId: any, handler: any) => () => void;
    handle: (message: any) => Promise<void>;
    dispose(): void;
};
export const XIAPACK_RPC_CHANNEL: "xiadev-extension-v1";
export const XIAPACK_COMMAND_RUN: "command.invoke";
export const XIAPACK_COMMAND_READY: "command.ready";
export const XIAPACK_COMMAND_CANCEL: "command.cancel";
export const XIAPACK_COMMAND_RESULT: "command.result";
