export function createXiapackUiAutomationTarget({ windowRef, target, identity }: {
    windowRef: any;
    target: any;
    identity: any;
}): {
    handle: (event: any) => Promise<boolean>;
    dispose(): void;
};
export const XIAPACK_UI_CHANNEL: "xiapack-observed-ui-v1";
