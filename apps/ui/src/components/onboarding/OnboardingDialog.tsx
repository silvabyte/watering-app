import { Droplets } from "lucide-react";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { getRootStore } from "@/stores";
import type { MeasurementUnit } from "@/types";

type OnboardingStep = "welcome" | "preferences" | "first-property";

export const OnboardingDialog = observer(function OnboardingDialog() {
  const { userStore, propertyStore, uiStore } = getRootStore();

  const [step, setStep] = useState<OnboardingStep>("welcome");
  const [measurementUnit, setMeasurementUnit] = useState<MeasurementUnit>(
    userStore.preferences.measurementUnit
  );
  const [propertyName, setPropertyName] = useState("My Property");

  const handleComplete = () => {
    // Save preferences
    userStore.setMeasurementUnit(measurementUnit);

    // Create first property
    propertyStore.createProperty(propertyName);

    // Mark onboarding complete
    userStore.completeOnboarding();

    // Close dialog
    uiStore.closePanel("onboarding");
  };

  const isOpen = uiStore.isPanelOpen("onboarding");

  return (
    <Dialog open={isOpen}>
      <DialogContent
        className="sm:max-w-md"
        onInteractOutside={(e: Event) => e.preventDefault()}
      >
        {step === "welcome" && (
          <>
            <DialogHeader className="text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
                <Droplets className="h-8 w-8 text-primary" />
              </div>
              <DialogTitle className="text-2xl">
                Welcome to watering.app
              </DialogTitle>
              <DialogDescription className="text-base">
                Plan and manage your smart watering system with an intuitive
                canvas interface.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button className="w-full" onClick={() => setStep("preferences")}>
                Get Started
              </Button>
            </DialogFooter>
          </>
        )}

        {step === "preferences" && (
          <>
            <DialogHeader>
              <DialogTitle>Set Your Preferences</DialogTitle>
              <DialogDescription>
                Choose your preferred measurement unit. You can change this
                later.
              </DialogDescription>
            </DialogHeader>
            <div className="py-4">
              <Label className="font-medium text-base">Measurement Unit</Label>
              <RadioGroup
                className="mt-3 space-y-3"
                onValueChange={(value) =>
                  setMeasurementUnit(value as MeasurementUnit)
                }
                value={measurementUnit}
              >
                <div className="flex cursor-pointer items-center space-x-3 rounded-lg border p-4 transition-colors hover:bg-muted/50">
                  <RadioGroupItem id="feet" value="feet" />
                  <Label className="flex-1 cursor-pointer" htmlFor="feet">
                    <span className="font-medium">Feet</span>
                    <span className="ml-2 text-muted-foreground">
                      (imperial)
                    </span>
                  </Label>
                </div>
                <div className="flex cursor-pointer items-center space-x-3 rounded-lg border p-4 transition-colors hover:bg-muted/50">
                  <RadioGroupItem id="meters" value="meters" />
                  <Label className="flex-1 cursor-pointer" htmlFor="meters">
                    <span className="font-medium">Meters</span>
                    <span className="ml-2 text-muted-foreground">(metric)</span>
                  </Label>
                </div>
              </RadioGroup>
            </div>
            <DialogFooter className="gap-2 sm:gap-0">
              <Button onClick={() => setStep("welcome")} variant="ghost">
                Back
              </Button>
              <Button onClick={() => setStep("first-property")}>
                Continue
              </Button>
            </DialogFooter>
          </>
        )}

        {step === "first-property" && (
          <>
            <DialogHeader>
              <DialogTitle>Create Your First Property</DialogTitle>
              <DialogDescription>
                Name your property to get started. This could be your home, a
                client's yard, etc.
              </DialogDescription>
            </DialogHeader>
            <div className="py-4">
              <Label className="font-medium text-base" htmlFor="property-name">
                Property Name
              </Label>
              <Input
                autoFocus
                className="mt-2"
                id="property-name"
                onChange={(e) => setPropertyName(e.target.value)}
                placeholder="e.g., Home, Client - Smith Residence"
                value={propertyName}
              />
            </div>
            <DialogFooter className="gap-2 sm:gap-0">
              <Button onClick={() => setStep("preferences")} variant="ghost">
                Back
              </Button>
              <Button disabled={!propertyName.trim()} onClick={handleComplete}>
                Create Property
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
});
