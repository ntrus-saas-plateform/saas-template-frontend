import fs from "node:fs";

const path =
  "e:/whatif/saas-template-frontend/app/(edge-console)/edge/commercial/page.tsx";
let s = fs.readFileSync(path, "utf8");

const start = s.indexOf("{/* Formulaires convertis en EdgeFormModal");
const end = s.lastIndexOf("</EdgeStudioShell>");
if (start < 0 || end < 0) {
  console.error("markers not found", { start, end });
  process.exit(1);
}

const modals = `      {/* Formulaires convertis en EdgeFormModal : rendus hors des
          conditionnels de section/onglet (même gate de permission que le
          formulaire d'origine) pour survivre aux changements d'onglet. */}
      <EdgePermissionGate permission="platform:commercial:markets:manage">
        <EdgeFormModal
          open={marketOpen}
          onOpenChange={setMarketOpen}
          title="Register market"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            if (!marketVerticalId.trim()) {
              setFormError("Select a vertical for the market.");
              return;
            }
            createMarket.mutate();
          }}
          submitting={createMarket.isPending}
          submitLabel="Create market"
          error={formError}
          testId="market-form"
        >
          <Field label="Code" required>
            <Input
              value={marketCode}
              onChange={(e) => setMarketCode(e.target.value)}
              required
            />
          </Field>
          <Field label="Name" required>
            <Input
              value={marketName}
              onChange={(e) => setMarketName(e.target.value)}
              required
            />
          </Field>
          <Field label="Description">
            <Textarea
              value={marketDescription}
              onChange={(e) => setMarketDescription(e.target.value)}
              rows={3}
            />
          </Field>
          <Field label="Geographic scope" hint="e.g. FR, EU, GLOBAL">
            <Input
              value={marketGeographicScope}
              onChange={(e) => setMarketGeographicScope(e.target.value)}
            />
          </Field>
          <Field label="Vertical" required>
            <ListOrUuidField
              value={marketVerticalId}
              onChange={setMarketVerticalId}
              options={verticalPickOptions}
              placeholder="Select vertical"
              fallbackPlaceholder="Vertical ID"
              required
            />
          </Field>
        </EdgeFormModal>
      </EdgePermissionGate>

      <EdgeFormModal
        open={researchProjectOpen}
        onOpenChange={setResearchProjectOpen}
        title="Research projects"
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          if (!researchMarketId.trim()) {
            setFormError("Select a market before starting research.");
            return;
          }
          void edgeApi
            .createCommercialResearchProject({
              marketId: researchMarketId,
              code: researchCode,
              title: researchTitle,
              researchQuestion: researchQuestion.trim() || null,
              hypothesis: researchHypothesis.trim() || null,
              methodology: researchMethodology.trim() || null,
            })
            .then(() => {
              setResearchCode("");
              setResearchTitle("");
              setResearchQuestion("");
              setResearchHypothesis("");
              setResearchMethodology("");
              setResearchProjectOpen(false);
              void researchProjectsQuery.refetch();
            })
            .catch((err) => {
              setFormError(
                err instanceof EdgeApiError
                  ? err.message
                  : "Research project failed",
              );
            });
        }}
        submitLabel="Start project"
        error={formError}
        testId="research-project-form"
      >
        <Field label="Market" required>
          <ListOrUuidField
            value={researchMarketId}
            onChange={setResearchMarketId}
            options={(marketsQuery.data ?? []).map((m) => ({
              id: m.id,
              label: \`\${m.code} — \${m.name}\`,
            }))}
            placeholder="Select market"
            fallbackPlaceholder="Market ID"
            required
          />
        </Field>
        <Field label="Project code" required>
          <Input
            value={researchCode}
            onChange={(e) => setResearchCode(e.target.value)}
            required
          />
        </Field>
        <Field label="Title" required>
          <Input
            value={researchTitle}
            onChange={(e) => setResearchTitle(e.target.value)}
            required
          />
        </Field>
        <Field label="Research question">
          <Textarea
            value={researchQuestion}
            onChange={(e) => setResearchQuestion(e.target.value)}
            rows={2}
          />
        </Field>
        <Field label="Hypothesis">
          <Textarea
            value={researchHypothesis}
            onChange={(e) => setResearchHypothesis(e.target.value)}
            rows={2}
          />
        </Field>
        <Field label="Methodology">
          <Input
            value={researchMethodology}
            onChange={(e) => setResearchMethodology(e.target.value)}
          />
        </Field>
      </EdgeFormModal>

      <EdgePermissionGate permission="platform:commercial:icp:manage">
        <EdgeFormModal
          open={icpOpen}
          onOpenChange={setIcpOpen}
          title="Create ICP"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            if (!productId || !icpVerticalId) {
              setFormError("Select a product and vertical for the ICP.");
              return;
            }
            createIcp.mutate();
          }}
          submitting={createIcp.isPending}
          submitLabel="Create ICP"
          error={formError}
          testId="icp-form"
        >
          <Field label="Code" required>
            <Input
              value={icpCode}
              onChange={(e) => setIcpCode(e.target.value)}
              required
            />
          </Field>
          <Field label="Name" required>
            <Input
              value={icpName}
              onChange={(e) => setIcpName(e.target.value)}
              required
            />
          </Field>
          <Field label="Description">
            <Textarea
              value={icpDescription}
              onChange={(e) => setIcpDescription(e.target.value)}
              rows={3}
            />
          </Field>
          <Field label="Vertical" required>
            <ListOrUuidField
              value={icpVerticalId}
              onChange={setIcpVerticalId}
              options={verticalPickOptions}
              placeholder="Select vertical"
              fallbackPlaceholder="Vertical ID"
              required
            />
          </Field>
          <Field label="Segment IDs" hint="Comma-separated segment UUIDs">
            <Input
              value={icpSegmentIds}
              onChange={(e) => setIcpSegmentIds(e.target.value)}
              placeholder="uuid, uuid"
            />
          </Field>
        </EdgeFormModal>
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:commercial:packages:manage">
        <EdgeFormModal
          open={packageOpen}
          onOpenChange={setPackageOpen}
          title="Create solution package"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            if (!productId) {
              setFormError("Select a product before creating a package.");
              return;
            }
            createPackage.mutate();
          }}
          submitting={createPackage.isPending}
          submitLabel="Create package"
          error={formError}
          testId="package-form"
        >
          <Field label="Code" required>
            <Input
              value={pkgCode}
              onChange={(e) => setPkgCode(e.target.value)}
              required
            />
          </Field>
          <Field label="Name" required>
            <Input
              value={pkgName}
              onChange={(e) => setPkgName(e.target.value)}
              required
            />
          </Field>
          <Field label="Description">
            <Textarea
              value={pkgDescription}
              onChange={(e) => setPkgDescription(e.target.value)}
              rows={3}
            />
          </Field>
          <Field label="Package type">
            <Select
              value={pkgType}
              onChange={(e) => setPkgType(e.target.value)}
            >
              {PACKAGE_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </Select>
          </Field>
        </EdgeFormModal>
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:commercial:packages:manage">
        <EdgeFormModal
          open={capabilityOpen}
          onOpenChange={setCapabilityOpen}
          title="Link capability"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            const fn =
              capabilityTarget.offerType === "plan"
                ? edgeApi.addCommercialPlanCapability
                : capabilityTarget.offerType === "addon"
                  ? edgeApi.addCommercialAddonCapability
                  : edgeApi.addSolutionPackageCapability;
            const parsedLimit = Number(capabilityTarget.numericLimit);
            const numericLimit =
              capabilityTarget.numericLimit.trim() !== "" &&
              Number.isFinite(parsedLimit) &&
              parsedLimit >= 0
                ? Math.floor(parsedLimit)
                : undefined;
            void fn(capabilityTarget.offerId, {
              capabilityId: capabilityTarget.capabilityId,
              inclusionType: capabilityTarget.inclusionType,
              ...(numericLimit != null ? { numericLimit } : {}),
            }).then(() => {
              setCapabilityTarget((c) => ({
                ...c,
                capabilityId: "",
                numericLimit: "",
              }));
              setCapabilityOpen(false);
              void queryClient.invalidateQueries({
                queryKey: ["edge", "commercial", "offer-capabilities"],
              });
            });
          }}
          submitLabel="Link capability"
          error={formError}
          testId="capability-form"
          steps={[
            {
              id: "offer",
              label: "Offer",
              content: (
                <>
                  <Field label="Offer type" required>
                    <Select
                      value={capabilityTarget.offerType}
                      onChange={(e) =>
                        setCapabilityTarget((c) => ({
                          ...c,
                          offerType: e.target.value as
                            | "package"
                            | "plan"
                            | "addon",
                          offerId: "",
                        }))
                      }
                    >
                      <option value="package">Package</option>
                      <option value="plan">Plan</option>
                      <option value="addon">Add-on</option>
                    </Select>
                  </Field>
                  <Field label="Offer" required>
                    <ListOrUuidField
                      value={capabilityTarget.offerId}
                      onChange={(offerId) =>
                        setCapabilityTarget((c) => ({ ...c, offerId }))
                      }
                      options={capabilityOfferOptions}
                      placeholder="Select offer"
                      fallbackPlaceholder="Offer ID"
                      required
                      aria-label="Capability offer"
                    />
                  </Field>
                </>
              ),
            },
            {
              id: "capability",
              label: "Capability & quota",
              content: (
                <>
                  <Field label="Capability" required>
                    <ListOrUuidField
                      value={capabilityTarget.capabilityId}
                      onChange={(capabilityId) =>
                        setCapabilityTarget((c) => ({ ...c, capabilityId }))
                      }
                      options={capabilityPickOptions}
                      placeholder="Select capability"
                      fallbackPlaceholder="P1 capability ID"
                      required
                      aria-label="Capability"
                    />
                  </Field>
                  <Field label="Inclusion type">
                    <Select
                      value={capabilityTarget.inclusionType}
                      onChange={(e) =>
                        setCapabilityTarget((c) => ({
                          ...c,
                          inclusionType: e.target.value,
                        }))
                      }
                      aria-label="Inclusion type"
                    >
                      {INCLUSION_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Numeric quota limit">
                    <Input
                      type="number"
                      min={0}
                      step={1}
                      value={capabilityTarget.numericLimit}
                      onChange={(e) =>
                        setCapabilityTarget((c) => ({
                          ...c,
                          numericLimit: e.target.value,
                        }))
                      }
                      aria-label="Numeric limit"
                    />
                  </Field>
                </>
              ),
            },
          ]}
        />
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:commercial:plans:manage">
        <EdgeFormModal
          open={planOpen}
          onOpenChange={setPlanOpen}
          title="Create plan"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            if (!productId) {
              setFormError("Select a product before creating a plan.");
              return;
            }
            createPlan.mutate();
          }}
          submitting={createPlan.isPending}
          submitLabel="Create plan"
          error={formError}
          testId="plan-form"
        >
          <Field label="Code" required>
            <Input
              value={planCode}
              onChange={(e) => setPlanCode(e.target.value)}
              required
            />
          </Field>
          <Field label="Name" required>
            <Input
              value={planName}
              onChange={(e) => setPlanName(e.target.value)}
              required
            />
          </Field>
          <Field label="Description">
            <Textarea
              value={planDescription}
              onChange={(e) => setPlanDescription(e.target.value)}
              rows={3}
            />
          </Field>
          <Field label="Plan tier" required>
            <Select
              value={planTier}
              onChange={(e) => setPlanTier(e.target.value)}
            >
              {PLAN_TIERS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Solution package">
            <Select
              value={planPackageId}
              onChange={(e) => setPlanPackageId(e.target.value)}
            >
              <option value="">None</option>
              {(packagesQuery.data ?? []).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} — {p.name}
                </option>
              ))}
            </Select>
          </Field>
        </EdgeFormModal>
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:commercial:addons:manage">
        <EdgeFormModal
          open={addonOpen}
          onOpenChange={setAddonOpen}
          title="Create add-on"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            if (!productId) {
              setFormError("Select a product before creating an add-on.");
              return;
            }
            createAddon.mutate();
          }}
          submitting={createAddon.isPending}
          submitLabel="Create add-on"
          error={formError}
          testId="addon-form"
        >
          <Field label="Code" required>
            <Input
              value={addonCode}
              onChange={(e) => setAddonCode(e.target.value)}
              required
            />
          </Field>
          <Field label="Name" required>
            <Input
              value={addonName}
              onChange={(e) => setAddonName(e.target.value)}
              required
            />
          </Field>
          <Field label="Description">
            <Textarea
              value={addonDescription}
              onChange={(e) => setAddonDescription(e.target.value)}
              rows={3}
            />
          </Field>
          <Field label="Add-on type">
            <Select
              value={addonType}
              onChange={(e) => setAddonType(e.target.value)}
            >
              {ADDON_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </Select>
          </Field>
        </EdgeFormModal>
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:pricing:manage">
        <EdgeFormModal
          open={priceBookOpen}
          onOpenChange={setPriceBookOpen}
          title="Create price book"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            if (!productId) {
              setFormError("Select a product before creating a price book.");
              return;
            }
            createBook.mutate();
          }}
          submitting={createBook.isPending}
          submitLabel="Create price book"
          error={formError}
          testId="price-book-form"
        >
          <Field label="Code" required>
            <Input
              value={bookCode}
              onChange={(e) => setBookCode(e.target.value)}
              required
            />
          </Field>
          <Field label="Name" required>
            <Input
              value={bookName}
              onChange={(e) => setBookName(e.target.value)}
              required
            />
          </Field>
          <Field label="Currency" required>
            <Input
              value={bookCurrency}
              onChange={(e) => setBookCurrency(e.target.value)}
              required
              maxLength={3}
              placeholder="USD"
            />
          </Field>
          <Field label="Geographic scope">
            <Input
              value={bookGeographicScope}
              onChange={(e) => setBookGeographicScope(e.target.value)}
              placeholder="e.g. FR, EU"
            />
          </Field>
        </EdgeFormModal>
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:pricing:manage">
        <EdgeFormModal
          open={priceEntryOpen}
          onOpenChange={setPriceEntryOpen}
          title="Add price entry"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            if (!selectedBookId || !entryItemId || !entryAmount.trim()) {
              setFormError(
                "Price book, commercial item and decimal amount are required.",
              );
              return;
            }
            addEntry.mutate();
          }}
          submitting={addEntry.isPending}
          submitLabel="Add entry"
          error={formError}
          testId="price-entry-form"
        >
          <Field label="Price book" required>
            <Select
              value={selectedBookId}
              onChange={(e) => setSelectedBookId(e.target.value)}
              required
            >
              <option value="">Select price book</option>
              {(booksQuery.data ?? []).map((b) => (
                <option key={b.id} value={b.id}>
                  {b.code} ({b.currency})
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Item type" required>
            <Select
              value={entryItemType}
              onChange={(e) => {
                setEntryItemType(
                  e.target.value as "PLAN" | "PACKAGE" | "ADDON",
                );
                setEntryItemId("");
              }}
            >
              {PRICE_ITEM_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Commercial item" required>
            <Select
              value={entryItemId}
              onChange={(e) => setEntryItemId(e.target.value)}
              required
            >
              <option value="">Select item</option>
              {(entryItemType === "PLAN"
                ? (plansQuery.data ?? [])
                : entryItemType === "PACKAGE"
                  ? (packagesQuery.data ?? [])
                  : (addonsQuery.data ?? [])
              ).map((item) => (
                <option key={item.id} value={item.id}>
                  {item.code} — {item.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Amount" required>
            <Input
              value={entryAmount}
              onChange={(e) => setEntryAmount(e.target.value)}
              required
              placeholder="Decimal string"
            />
          </Field>
          <Field label="Currency">
            <Input
              value={entryCurrency}
              onChange={(e) => setEntryCurrency(e.target.value)}
              maxLength={3}
            />
          </Field>
          <Field label="Billing frequency">
            <Select
              value={entryBillingFrequency}
              onChange={(e) => setEntryBillingFrequency(e.target.value)}
            >
              {BILLING_FREQUENCIES.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Price source">
            <Select
              value={entryPriceSource}
              onChange={(e) =>
                setEntryPriceSource(
                  e.target.value as
                    | "MEASURED"
                    | "ESTIMATED"
                    | "NEEDS_RESEARCH",
                )
              }
              aria-label="Price source"
            >
              <option value="NEEDS_RESEARCH">NEEDS_RESEARCH (default)</option>
              <option value="ESTIMATED">ESTIMATED</option>
              <option value="MEASURED">MEASURED</option>
            </Select>
          </Field>
          <p className="type-xs text-[var(--text-muted)]">
            NEEDS_RESEARCH keeps the price book non-publishable until prices
            are researched (gate G11).
          </p>
        </EdgeFormModal>
      </EdgePermissionGate>

      <EdgeFormModal
        open={pricingPreviewOpen}
        onOpenChange={setPricingPreviewOpen}
        title="Pricing preview"
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          previewPrice.mutate();
        }}
        submitting={previewPrice.isPending}
        submitLabel="Preview"
        error={formError}
        testId="pricing-preview-form"
      >
        <Field label="Base amount" required>
          <Input
            value={previewAmount}
            onChange={(e) => setPreviewAmount(e.target.value)}
            required
          />
        </Field>
        <Field label="Currency" required>
          <Input
            value={previewCurrency}
            onChange={(e) => setPreviewCurrency(e.target.value)}
            required
            maxLength={3}
          />
        </Field>
        <Field label="Quantity" required>
          <Input
            value={previewQty}
            onChange={(e) => setPreviewQty(e.target.value)}
            required
          />
        </Field>
        <Field label="Model type">
          <Select
            value={previewModel}
            onChange={(e) => setPreviewModel(e.target.value)}
          >
            {PRICING_MODEL_TYPES.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </Select>
        </Field>
        {previewResult ? (
          <p className="type-sm text-[var(--text-primary)]">
            Result: {previewResult}
          </p>
        ) : null}
      </EdgeFormModal>

      <EdgePermissionGate permission="platform:pricing:discounts:manage">
        <EdgeFormModal
          open={discountPolicyOpen}
          onOpenChange={setDiscountPolicyOpen}
          title="Discount policies"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            createDiscountPolicy.mutate();
          }}
          submitting={createDiscountPolicy.isPending}
          submitLabel="Create discount policy"
          error={formError}
          testId="discount-policy-form"
        >
          <Field label="Code" required>
            <Input
              value={discountCode}
              onChange={(e) => setDiscountCode(e.target.value)}
              required
            />
          </Field>
          <Field label="Name" required>
            <Input
              value={discountName}
              onChange={(e) => setDiscountName(e.target.value)}
              required
            />
          </Field>
          <Field label="Discount type" required>
            <Select
              value={discountType}
              onChange={(e) => setDiscountType(e.target.value)}
            >
              {DISCOUNT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Max percentage" hint="Decimal string, e.g. 15">
            <Input
              value={discountMaxPercentage}
              onChange={(e) => setDiscountMaxPercentage(e.target.value)}
            />
          </Field>
          <Field label="Max amount" hint="Decimal string">
            <Input
              value={discountMaxAmount}
              onChange={(e) => setDiscountMaxAmount(e.target.value)}
            />
          </Field>
        </EdgeFormModal>
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:pricing:manage">
        <EdgeFormModal
          open={pricingModelOpen}
          onOpenChange={setPricingModelOpen}
          title="Create pricing model"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            createPricingModel.mutate();
          }}
          submitting={createPricingModel.isPending}
          submitLabel="Create pricing model"
          error={formError}
          testId="pricing-model-form"
        >
          <Field label="Model code" required>
            <Input
              value={pricingModelCode}
              onChange={(e) => setPricingModelCode(e.target.value)}
              required
            />
          </Field>
          <Field label="Model name" required>
            <Input
              value={pricingModelName}
              onChange={(e) => setPricingModelName(e.target.value)}
              required
            />
          </Field>
          <Field label="Model type">
            <Select
              value={pricingModelType}
              onChange={(e) => setPricingModelType(e.target.value)}
            >
              {PRICING_MODEL_TYPES.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Currency">
            <Input
              value={pricingModelCurrency}
              onChange={(e) => setPricingModelCurrency(e.target.value)}
              maxLength={3}
            />
          </Field>
        </EdgeFormModal>
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:pricing:manage">
        <EdgeFormModal
          open={usageMetricOpen}
          onOpenChange={setUsageMetricOpen}
          title="Create usage metric"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            createUsageMetric.mutate();
          }}
          submitting={createUsageMetric.isPending}
          submitLabel="Create usage metric"
          error={formError}
          testId="usage-metric-form"
        >
          <Field label="Metric code" required>
            <Input
              value={usageMetricCode}
              onChange={(e) => setUsageMetricCode(e.target.value)}
              required
            />
          </Field>
          <Field label="Metric name" required>
            <Input
              value={usageMetricName}
              onChange={(e) => setUsageMetricName(e.target.value)}
              required
            />
          </Field>
          <Field label="Description">
            <Textarea
              value={usageMetricDescription}
              onChange={(e) => setUsageMetricDescription(e.target.value)}
              rows={2}
            />
          </Field>
          <Field label="Source event">
            <Input
              value={usageMetricSourceEvent}
              onChange={(e) => setUsageMetricSourceEvent(e.target.value)}
              placeholder="e.g. api.request.completed"
            />
          </Field>
        </EdgeFormModal>
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:commercial:plans:manage">
        <EdgeFormModal
          open={enterpriseOpen}
          onOpenChange={setEnterpriseOpen}
          title="Create enterprise template"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            if (!productId) {
              setFormError(
                "Select a product before creating an enterprise template.",
              );
              return;
            }
            createEnterprise.mutate();
          }}
          submitting={createEnterprise.isPending}
          submitLabel="Create enterprise template"
          error={formError}
          testId="enterprise-template-form"
        >
          <Field label="Code" required>
            <Input
              value={entCode}
              onChange={(e) => setEntCode(e.target.value)}
              required
            />
          </Field>
          <Field label="Name" required>
            <Input
              value={entName}
              onChange={(e) => setEntName(e.target.value)}
              required
            />
          </Field>
          <Field label="Description">
            <Textarea
              value={entDescription}
              onChange={(e) => setEntDescription(e.target.value)}
              rows={3}
            />
          </Field>
          <Field label="Deployment mode" required>
            <Select
              value={entDeploymentMode}
              onChange={(e) => setEntDeploymentMode(e.target.value)}
            >
              {DEPLOYMENT_MODES.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Solution package">
            <Select
              value={entPackageId}
              onChange={(e) => setEntPackageId(e.target.value)}
            >
              <option value="">None</option>
              {(packagesQuery.data ?? []).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} — {p.name}
                </option>
              ))}
            </Select>
          </Field>
        </EdgeFormModal>
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:commercial:personas:manage">
        <EdgeFormModal
          open={personaOpen}
          onOpenChange={setPersonaOpen}
          title="Create persona"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            if (!personaRoleLabel.trim()) {
              setFormError("Role label is required.");
              return;
            }
            createPersona.mutate();
          }}
          submitting={createPersona.isPending}
          submitLabel="Create persona"
          error={formError}
          testId="persona-form"
        >
          <Field label="Code" required>
            <Input
              value={personaCode}
              onChange={(e) => setPersonaCode(e.target.value)}
              required
            />
          </Field>
          <Field label="Name" required>
            <Input
              value={personaName}
              onChange={(e) => setPersonaName(e.target.value)}
              required
            />
          </Field>
          <Field label="Role label" required>
            <Input
              value={personaRoleLabel}
              onChange={(e) => setPersonaRoleLabel(e.target.value)}
              required
              placeholder="e.g. Pharmacy Owner"
            />
          </Field>
          <Field label="Influence level">
            <Input
              value={personaInfluence}
              onChange={(e) => setPersonaInfluence(e.target.value)}
              placeholder="HIGH | MEDIUM | LOW"
            />
          </Field>
          <Field label="Decision authority">
            <Input
              value={personaAuthority}
              onChange={(e) => setPersonaAuthority(e.target.value)}
              placeholder="APPROVER | INFLUENCER | USER"
            />
          </Field>
        </EdgeFormModal>
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:commercial:personas:manage">
        <EdgeFormModal
          open={buyingCommitteeOpen}
          onOpenChange={setBuyingCommitteeOpen}
          title="Create buying committee"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            createBuyingCommittee.mutate();
          }}
          submitting={createBuyingCommittee.isPending}
          submitLabel="Create buying committee"
          error={formError}
          testId="buying-committee-form"
        >
          <Field label="Committee code" required>
            <Input
              value={committeeCode}
              onChange={(e) => setCommitteeCode(e.target.value)}
              required
            />
          </Field>
          <Field label="Committee name" required>
            <Input
              value={committeeName}
              onChange={(e) => setCommitteeName(e.target.value)}
              required
            />
          </Field>
          <Field label="Roles" hint="Comma-separated role labels">
            <Input
              value={committeeRoles}
              onChange={(e) => setCommitteeRoles(e.target.value)}
              placeholder="Buyer, Champion, Economic buyer"
            />
          </Field>
        </EdgeFormModal>
      </EdgePermissionGate>

      <EdgePermissionGate permission="platform:commercial:personas:manage">
        <EdgeFormModal
          open={decisionJourneyOpen}
          onOpenChange={setDecisionJourneyOpen}
          title="Create decision journey"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            createDecisionJourney.mutate();
          }}
          submitting={createDecisionJourney.isPending}
          submitLabel="Create decision journey"
          error={formError}
          testId="decision-journey-form"
        >
          <Field label="Journey code" required>
            <Input
              value={journeyCode}
              onChange={(e) => setJourneyCode(e.target.value)}
              required
            />
          </Field>
          <Field label="Journey name" required>
            <Input
              value={journeyName}
              onChange={(e) => setJourneyName(e.target.value)}
              required
            />
          </Field>
          <Field label="Stages" hint="Comma-separated stage names">
            <Input
              value={journeyStages}
              onChange={(e) => setJourneyStages(e.target.value)}
              placeholder="Awareness, Evaluation, Decision"
            />
          </Field>
        </EdgeFormModal>
      </EdgePermissionGate>

      <EdgeFormModal
        open={manualConfigureOpen}
        onOpenChange={setManualConfigureOpen}
        title="Manual configure"
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          if (!productId || !configPlanId) {
            setFormError("Select a product and plan.");
            return;
          }
          configureOffer.mutate();
        }}
        submitting={configureOffer.isPending}
        submitLabel="Evaluate configuration"
        error={formError}
        testId="manual-configure-form"
      >
        <Field label="Plan" required>
          <Select
            value={configPlanId}
            onChange={(e) => setConfigPlanId(e.target.value)}
            required
          >
            <option value="">Select plan</option>
            {(plansQuery.data ?? []).map((p) => (
              <option key={p.id} value={p.id}>
                {p.code} — {p.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Package">
          <Select
            value={configPackageId}
            onChange={(e) => setConfigPackageId(e.target.value)}
          >
            <option value="">None</option>
            {(packagesQuery.data ?? []).map((p) => (
              <option key={p.id} value={p.id}>
                {p.code} — {p.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Geographic scope">
          <Input
            value={configGeographicScope}
            onChange={(e) => setConfigGeographicScope(e.target.value)}
          />
        </Field>
        <Field label="Deployment mode">
          <Select
            value={configDeploymentMode}
            onChange={(e) => setConfigDeploymentMode(e.target.value)}
          >
            <option value="">Unspecified</option>
            {DEPLOYMENT_MODES.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </Select>
        </Field>
        {configResult ? (
          <p className="type-sm text-[var(--text-primary)]">{configResult}</p>
        ) : null}
      </EdgeFormModal>

      <EdgeFormModal
        open={offerWizardOpen}
        onOpenChange={setOfferWizardOpen}
        title="Guided offer wizard"
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          runOfferWizard.mutate();
        }}
        submitting={runOfferWizard.isPending}
        submitLabel="Run wizard"
        error={formError}
        testId="offer-wizard-form"
        steps={[
          {
            id: "scope",
            label: "Scope",
            content: (
              <>
                <Field label="Product code" required>
                  <Select
                    value={wizardProductCode}
                    onChange={(e) =>
                      setWizardProductCode(
                        e.target.value as
                          | "SYNTIX_PHARMA"
                          | "OKAPI_RESTAURANT",
                      )
                    }
                  >
                    <option value="SYNTIX_PHARMA">SYNTIX_PHARMA</option>
                    <option value="OKAPI_RESTAURANT">OKAPI_RESTAURANT</option>
                  </Select>
                </Field>
                <Field label="Sites">
                  <Input
                    type="number"
                    min={0}
                    value={wizardSites}
                    onChange={(e) => setWizardSites(e.target.value)}
                  />
                </Field>
                <Field label="Users">
                  <Input
                    type="number"
                    min={0}
                    value={wizardUsers}
                    onChange={(e) => setWizardUsers(e.target.value)}
                  />
                </Field>
              </>
            ),
          },
          {
            id: "recommendation",
            label: "Needs & mode",
            content: (
              <>
                <Field
                  label="Needs"
                  hint="Comma-separated, e.g. delivery, analytics"
                >
                  <Input
                    value={wizardNeeds}
                    onChange={(e) => setWizardNeeds(e.target.value)}
                  />
                </Field>
                <Field label="Mode">
                  <Select
                    value={wizardMode}
                    onChange={(e) =>
                      setWizardMode(
                        e.target.value as "MANUAL" | "RULE_BASED" | "GUIDED",
                      )
                    }
                  >
                    <option value="GUIDED">GUIDED</option>
                    <option value="RULE_BASED">RULE_BASED</option>
                    <option value="MANUAL">MANUAL</option>
                  </Select>
                </Field>
                {wizardResult ? (
                  <p className="type-sm text-[var(--text-primary)]">
                    {wizardResult}
                  </p>
                ) : null}
              </>
            ),
          },
        ]}
      />
    `;

const next = s.slice(0, start) + modals + s.slice(end);
fs.writeFileSync(path, next);
console.log("patched modals ok", { before: s.length, after: next.length });
