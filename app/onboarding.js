import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import { AlertTriangle, Check, Eye, EyeOff, Droplets, Router, Wifi } from 'lucide-react-native';
import { Button, Badge, Card, Input, Progress, Text } from 'panelui-native';
import { Linking, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCSSVariable } from 'uniwind';
import { deviceSetupService } from '../src/services/device/deviceSetupService';
import { useDeviceStore } from '../src/stores/deviceStore';

const STEP_COUNT = 6;

const STAGES = {
  credentials: 'Credentials received',
  connecting: 'Connecting to household Wi-Fi',
  discovering: 'Searching for the controller',
};

function getErrorMessage(error) {
  if (typeof error?.message === 'string') return error.message;
  return 'Setup could not be completed. Check the connection and try again.';
}

export default function OnboardingScreen({ setupService = deviceSetupService } = {}) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [infoColor, warningColor, errorColor, successColor, mutedColor] = useCSSVariable([
    '--color-info',
    '--color-warning',
    '--color-destructive',
    '--color-success',
    '--color-muted-foreground',
  ]);
  const configuredDevice = useDeviceStore((state) => state.configuredDevice);
  const connectionInfoLoaded = useDeviceStore((state) => state.connectionInfoLoaded);
  const connectionSetupError = useDeviceStore((state) => state.connectionSetupError);
  const onboardingStatusError = useDeviceStore((state) => state.onboardingStatusError);
  const hydrateConfiguredDevice = useDeviceStore((state) => state.hydrateConfiguredDevice);
  const saveConfiguredDevice = useDeviceStore((state) => state.saveConfiguredDevice);
  const skipOnboarding = useDeviceStore((state) => state.skipOnboarding);
  const completeOnboarding = useDeviceStore((state) => state.completeOnboarding);
  const setDeviceConnected = useDeviceStore((state) => state.setDeviceConnected);

  const [step, setStep] = useState(1);
  const [ssid, setSsid] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [checkingNetwork, setCheckingNetwork] = useState(false);
  const [stage, setStage] = useState('credentials');
  const [error, setError] = useState(connectionSetupError);
  const [previewDevice, setPreviewDevice] = useState(null);
  const [ssidError, setSsidError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const operationController = useRef(null);
  const stageRef = useRef('credentials');

  useEffect(() => {
    if (!connectionInfoLoaded) void hydrateConfiguredDevice();
  }, [connectionInfoLoaded, hydrateConfiguredDevice]);

  useEffect(
    () => () => {
      operationController.current?.abort();
    },
    []
  );

  function beginOperation() {
    operationController.current?.abort();
    const controller = new AbortController();
    operationController.current = controller;
    return controller;
  }

  function endOperation(controller) {
    if (operationController.current === controller) operationController.current = null;
  }

  async function completeSetup(device) {
    if (device.simulated === true) {
      const completion = await completeOnboarding();
      if (!completion.ok) {
        setError(completion.error);
        return false;
      }

      setDeviceConnected(false);
      setPreviewDevice(device);
      setPassword('');
      setSsid('');
      setError('');
      setStep(6);
      return true;
    }

    const result = await saveConfiguredDevice(device);
    if (!result.ok) {
      setError(result.error);
      setStep(5);
      return false;
    }

    setDeviceConnected(true);
    const completion = await completeOnboarding();
    if (!completion.ok) {
      setError(completion.error);
      setStep(5);
      return false;
    }

    setPassword('');
    setSsid('');
    setError('');
    setStep(6);
    return true;
  }

  async function skipForNow() {
    if (busy) return;
    setBusy(true);
    setError('');

    try {
      const result = await skipOnboarding();
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.replace('/(tabs)');
    } finally {
      setBusy(false);
    }
  }

  async function openWifiSettings() {
    setError('');
    if (Platform.OS !== 'android' || typeof Linking.sendIntent !== 'function') {
      setError(
        'This platform cannot open Android Wi-Fi settings directly. Open Wi-Fi settings manually, connect to WaterFlow-Setup, then return here.'
      );
      return;
    }

    try {
      await Linking.sendIntent('android.settings.WIFI_SETTINGS');
    } catch {
      setError('Wi-Fi settings could not be opened. Open Android Settings and choose Wi-Fi.');
    }
  }

  async function checkSetupNetwork() {
    setCheckingNetwork(true);
    setError('');
    const controller = beginOperation();

    try {
      const result = await setupService.checkSetupNetwork({
        signal: controller.signal,
      });
      if (result.state === 'connected') {
        setBusy(true);
        stageRef.current = 'discovering';
        setStage('discovering');
        setStep(5);
        const device = await setupService.discoverExistingDevice({
          signal: controller.signal,
          lastKnownIp: configuredDevice?.ip,
          expectedDeviceId: configuredDevice?.deviceId,
        });
        await completeSetup(device);
      } else {
        setStep(3);
      }
    } catch (operationError) {
      if (operationError?.name !== 'AbortError') {
        setError(getErrorMessage(operationError));
        setStep(2);
      }
    } finally {
      endOperation(controller);
      setCheckingNetwork(false);
      setBusy(false);
    }
  }

  async function retryDiscovery() {
    setBusy(true);
    setError('');
    stageRef.current = 'discovering';
    setStage('discovering');
    const controller = beginOperation();

    try {
      const device = await setupService.discoverExistingDevice({
        signal: controller.signal,
        lastKnownIp: configuredDevice?.ip,
        expectedDeviceId: configuredDevice?.deviceId,
      });
      await completeSetup(device);
    } catch (operationError) {
      if (operationError?.name !== 'AbortError') setError(getErrorMessage(operationError));
    } finally {
      endOperation(controller);
      setBusy(false);
    }
  }

  async function submitWifiCredentials() {
    const nextSsidError = ssid.trim() ? '' : 'Enter your household Wi-Fi network name.';
    const nextPasswordError = password ? '' : 'Enter your household Wi-Fi password.';
    setSsidError(nextSsidError);
    setPasswordError(nextPasswordError);
    if (nextSsidError || nextPasswordError) return;

    setBusy(true);
    setError('');
    stageRef.current = 'credentials';
    setStage('credentials');
    setStep(4);
    const controller = beginOperation();

    try {
      const device = await setupService.provisionAndDiscover({
        ssid,
        password,
        signal: controller.signal,
        lastKnownIp: configuredDevice?.ip,
        expectedDeviceId: configuredDevice?.deviceId,
        onStage(nextStage) {
          stageRef.current = nextStage;
          setStage(nextStage);
          if (nextStage === 'discovering') setStep(5);
          else setStep(4);
        },
      });
      await completeSetup(device);
    } catch (operationError) {
      if (operationError?.name !== 'AbortError') {
        setError(getErrorMessage(operationError));
        setStep(stageRef.current === 'discovering' ? 5 : 3);
      }
    } finally {
      endOperation(controller);
      setBusy(false);
      setPassword('');
    }
  }

  function cancelSetup() {
    operationController.current?.abort();
    operationController.current = null;
    setBusy(false);
    setCheckingNetwork(false);
    stageRef.current = 'credentials';
    setStage('credentials');
    setStep(3);
  }

  const progress = ((step - 1) / (STEP_COUNT - 1)) * 100;
  const stepLabel =
    step === 6
      ? previewDevice
        ? 'Preview complete'
        : 'Setup complete'
      : `Step ${step} of ${STEP_COUNT}`;

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerStyle={{
        paddingTop: insets.top + 16,
        paddingBottom: Math.max(insets.bottom, 24) + 24,
        paddingHorizontal: 20,
        gap: 20,
      }}
      keyboardShouldPersistTaps="handled"
    >
      <View className="gap-3">
        <View className="flex-row items-center justify-between">
          <Text size="sm" weight="semibold" muted>
            WATERFLOW SETUP
          </Text>
          <Badge variant={step === 6 && !previewDevice ? 'success' : 'info'}>{stepLabel}</Badge>
        </View>
        <Progress
          value={progress}
          label="Setup progress"
          valueLabel={`${step} / ${STEP_COUNT}`}
          accessibilityLabel="Setup progress"
        />
      </View>

      {connectionSetupError ? (
        <Card className="border-warning/40">
          <Card.Content className="flex-row items-start gap-3 p-4">
            <AlertTriangle size={18} color={warningColor} />
            <Text size="sm" className="flex-1">
              {connectionSetupError}
            </Text>
          </Card.Content>
        </Card>
      ) : null}

      {onboardingStatusError ? (
        <Card className="border-warning/40">
          <Card.Content className="flex-row items-start gap-3 p-4">
            <AlertTriangle size={18} color={warningColor} />
            <Text size="sm" className="flex-1">
              {onboardingStatusError}
            </Text>
          </Card.Content>
        </Card>
      ) : null}

      {error ? (
        <Card className="border-destructive/40">
          <Card.Content className="flex-row items-start gap-3 p-4">
            <AlertTriangle size={18} color={errorColor} />
            <Text size="sm" className="flex-1">
              {error}
            </Text>
          </Card.Content>
        </Card>
      ) : null}

      {step === 1 ? (
        <>
          <Card className="overflow-hidden">
            <Card.Content className="items-center gap-5 px-6 py-10">
              <View className="rounded-3xl bg-info-subtle p-5">
                <Droplets size={44} color={infoColor} />
              </View>
              <View className="items-center gap-2">
                <Text size="3xl" weight="bold" className="text-center">
                  {configuredDevice ? 'Reconnect your controller' : 'Set up WaterFlow'}
                </Text>
                <Text size="sm" muted className="text-center">
                  {configuredDevice
                    ? 'Update its Wi-Fi connection or recover access to your WaterFlow controller.'
                    : 'Monitor your tanks and manage your water transfer system from one place.'}
                </Text>
              </View>
            </Card.Content>
          </Card>

          <Card>
            <Card.Content className="gap-3 p-4">
              <View className="flex-row items-center gap-3">
                <Router size={20} color={infoColor} />
                <Text size="sm" weight="semibold" className="flex-1">
                  Your phone and controller need the same household Wi-Fi for normal use.
                </Text>
              </View>
              <Text size="sm" muted>
                First, connect to the controller’s temporary WaterFlow-Setup network. You’ll enter
                household Wi-Fi details here in the app.
              </Text>
            </Card.Content>
          </Card>

          <Button size="lg" fullWidth onPress={() => setStep(2)}>
            Set up device
          </Button>
          <Button variant="ghost" fullWidth loading={busy} onPress={skipForNow}>
            Skip for now
          </Button>
        </>
      ) : null}

      {step === 2 ? (
        <>
          <View className="gap-2">
            <Text size="2xl" weight="bold">
              Connect to WaterFlow
            </Text>
            <Text size="sm" muted>
              In Android Wi-Fi settings, select the controller’s temporary setup network. Return
              here afterward; WaterFlow will verify the connection before continuing.
            </Text>
          </View>

          <Card>
            <Card.Header>
              <Card.Title>WaterFlow-Setup</Card.Title>
              <Card.Description>Temporary controller network</Card.Description>
            </Card.Header>
            <Card.Content className="gap-3">
              <Text size="sm">
                If prompted, use the pairing password supplied with your controller or firmware.
                WaterFlow does not assume a default password.
              </Text>
              <Text size="sm" muted>
                Android may warn that this network has no internet access. Choose to stay connected.
              </Text>
            </Card.Content>
          </Card>

          <Button
            size="lg"
            fullWidth
            onPress={openWifiSettings}
            startContent={<Wifi size={18} />}
          >
            Open Android Wi-Fi settings
          </Button>
          <Button
            size="lg"
            fullWidth
            variant="outline"
            loading={checkingNetwork}
            onPress={checkSetupNetwork}
          >
            Verify setup connection
          </Button>
          <Button
            variant="ghost"
            fullWidth
            onPress={() =>
              setError(
                'Check that the controller is powered on, its setup network is visible, and Android remains connected even without internet.'
              )
            }
          >
            Troubleshooting
          </Button>
        </>
      ) : null}

      {step === 3 ? (
        <>
          <View className="gap-2">
            <Text size="2xl" weight="bold">
              Enter household Wi-Fi
            </Text>
            <Text size="sm" muted>
              These details are sent to the controller so it can join your household network.
              They stay in this screen’s memory only and are not saved to WaterFlow storage.
            </Text>
          </View>

          <Card>
            <Card.Content className="gap-4 p-4">
              <Input
                label="Wi-Fi network name (SSID)"
                placeholder="Enter network name"
                value={ssid}
                onChangeText={(value) => {
                  setSsid(value);
                  if (value.trim()) setSsidError('');
                }}
                errorMessage={ssidError}
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="off"
                importantForAutofill="no"
                isRequired
                avoidKeyboard
              />
              <View className="flex-row items-end gap-2">
                <Input
                  label="Wi-Fi password"
                  placeholder="Enter network password"
                  value={password}
                  onChangeText={(value) => {
                    setPassword(value);
                    if (value) setPasswordError('');
                  }}
                  errorMessage={passwordError}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="off"
                  importantForAutofill="no"
                  isRequired
                  avoidKeyboard
                  containerClassName="flex-1"
                />
                <Button
                  size="icon"
                  variant="outline"
                  accessibilityLabel={showPassword ? 'Hide Wi-Fi password' : 'Show Wi-Fi password'}
                  onPress={() => setShowPassword((visible) => !visible)}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </Button>
              </View>
            </Card.Content>
          </Card>

          <Card className="border-warning/30">
            <Card.Content className="flex-row items-start gap-3 p-4">
              <AlertTriangle size={18} color={warningColor} />
              <Text size="sm" className="flex-1">
                The proposed firmware endpoint uses local HTTP. Only continue on the controller’s
                secured setup network; this prototype does not provide end-to-end encryption.
              </Text>
            </Card.Content>
          </Card>

          <Button
            size="lg"
            fullWidth
            loading={busy}
            onPress={submitWifiCredentials}
          >
            Send Wi-Fi details
          </Button>
          <Button variant="ghost" fullWidth disabled={busy} onPress={() => setStep(2)}>
            Back to network instructions
          </Button>
        </>
      ) : null}

      {step === 4 || step === 5 ? (
        <>
          <View className="items-center gap-3 py-3">
            <View className="rounded-3xl bg-info-subtle p-5">
              {step === 5 ? (
                <Router size={36} color={infoColor} />
              ) : (
                <Wifi size={36} color={infoColor} />
              )}
            </View>
            <Text size="2xl" weight="bold" className="text-center">
              {step === 5 ? 'Finding your controller' : 'Connecting to household Wi-Fi'}
            </Text>
            <Text size="sm" muted className="text-center">
              {step === 5
                ? 'Waiting for the device to appear on the local network and verifying its identity.'
                : 'The controller is joining your router. Setup is not complete until the device confirms its connection.'}
            </Text>
          </View>

          {busy ? (
            <Card>
              <Card.Content className="gap-4 p-4">
                <Progress indeterminate label={STAGES[stage] || 'Connecting'} />
                {Object.entries(STAGES).map(([key, label]) => {
                  const completed =
                    (key === 'credentials' && stage !== 'credentials') ||
                    (key === 'connecting' && stage === 'discovering');
                  const current = stage === key;
                  return (
                    <View key={key} className="flex-row items-center gap-3">
                      <Check size={18} color={completed || current ? infoColor : mutedColor} />
                      <Text size="sm" muted={!completed && !current}>
                        {label}
                      </Text>
                    </View>
                  );
                })}
              </Card.Content>
            </Card>
          ) : null}

          <Text size="sm" muted>
            If the temporary network disappears, connect your phone to the same household Wi-Fi
            network and leave this screen open.
          </Text>

          {step === 5 && busy ? (
            <Button variant="outline" fullWidth onPress={openWifiSettings}>
              Open Wi-Fi settings
            </Button>
          ) : null}
          {busy ? (
            <Button variant="ghost" fullWidth onPress={cancelSetup}>
              Cancel setup
            </Button>
          ) : (
            <>
              <Button size="lg" fullWidth onPress={retryDiscovery}>
                Retry discovery
              </Button>
              <Button variant="ghost" fullWidth onPress={() => setStep(2)}>
                Back to network instructions
              </Button>
            </>
          )}
        </>
      ) : null}

      {step === 6 ? (
        <>
          <Card className="border-success/30">
            <Card.Content className="items-center gap-4 p-6">
              <View
                className={
                  previewDevice
                    ? 'rounded-3xl bg-info-subtle p-4'
                    : 'rounded-3xl bg-success-subtle p-4'
                }
              >
                <Check size={34} color={previewDevice ? infoColor : successColor} />
              </View>
              <View className="items-center gap-1">
                <Text size="2xl" weight="bold" className="text-center">
                  {previewDevice ? 'Setup preview complete' : 'Controller connected'}
                </Text>
                <Text size="sm" muted className="text-center">
                  {previewDevice
                    ? 'This was a simulated walkthrough. No hardware was contacted and no device details were saved.'
                    : 'Identity and API compatibility were verified. Connection details are saved on this device.'}
                </Text>
              </View>
            </Card.Content>
          </Card>

          {previewDevice || configuredDevice ? (
            <Card>
              <Card.Header>
                <Card.Title>{(previewDevice || configuredDevice).name}</Card.Title>
                <Card.Description>
                  {previewDevice ? 'Simulation preview · no hardware' : 'WaterFlow Controller'}
                </Card.Description>
              </Card.Header>
              <Card.Content className="gap-2">
                <Text size="sm">Device ID: {(previewDevice || configuredDevice).deviceId}</Text>
                <Text size="sm">
                  Firmware: {(previewDevice || configuredDevice).firmwareVersion}
                </Text>
                <Text size="sm">
                  Local address: {previewDevice ? 'Not assigned in preview' : configuredDevice.ip}
                </Text>
                <Text size="sm">API version: {(previewDevice || configuredDevice).apiVersion}</Text>
              </Card.Content>
            </Card>
          ) : null}

          <Card className="border-info/30">
            <Card.Content className="p-4">
              <Text size="sm">
                Live device telemetry is not enabled yet. The Dashboard will continue to show its
                clearly labeled simulation until an ESP32 event transport is implemented.
              </Text>
            </Card.Content>
          </Card>

          <Button size="lg" fullWidth onPress={() => router.replace('/(tabs)')}>
            {previewDevice ? 'Return to Dashboard' : 'Go to Dashboard'}
          </Button>
        </>
      ) : null}
    </ScrollView>
  );
}
