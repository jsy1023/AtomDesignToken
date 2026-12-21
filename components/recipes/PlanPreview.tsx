'use client';

// Renders a composition plan with the real registered components, so the
// /recipes live preview is the screen the plan actually describes — not a
// screenshot and not a look-alike. Every registered component id maps
// to its actual @/components/ui component; only an unknown id degrades to
// a labelled dashed box with its children, never to invented markup
// pretending to be a component. Plan scalar spellings (options/items,
// chart/tree data, table columns/rows) are parsed with the same shared
// parsers validation and codegen use.

import React, { useState } from 'react';
import type { CompositionNode } from '../../packages/figma-plugin/src/compositionPlan';
import {
  parsePlanChartData,
  parsePlanFooterColumns,
  parsePlanOptions,
  parsePlanTable,
  parsePlanTreeData,
} from '../../packages/figma-plugin/src/planOptions';
import {
  Accordion,
  Alert,
  Avatar,
  Badge,
  BottomNav,
  Breadcrumb,
  Button,
  Calendar,
  Card,
  Chart,
  Checkbox,
  Combobox,
  CommandPalette,
  Container,
  DatePicker,
  DropdownMenu,
  Eyebrow,
  Heading,
  Input,
  Layout,
  Media,
  Footer,
  Section,
  Split,
  Grid,
  Stack,
  Modal,
  Nav,
  NavItem,
  NavLink,
  Navbar,
  NavbarBrand,
  NavbarLink,
  NavbarNav,
  Offcanvas,
  Pagination,
  Progress,
  RadioGroup,
  Rating,
  Select,
  Separator,
  Sheet,
  Sidebar,
  SidebarContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  Skeleton,
  Slider,
  Stepper,
  Switch,
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Tabs,
  TabsList,
  TabsTrigger,
  Text,
  Textarea,
  ThemeSwitcher,
  Toast,
  ToggleGroup,
  TokenSelect,
  Tooltip,
  Tree,
} from '@/components/ui';

/** Every component id PlanPreview renders with its real component.
 * tests/recipesGallery.test.ts pins this to the manifest registry. */
export const PLAN_PREVIEW_COMPONENT_IDS = [
  'accordion', 'alert', 'avatar', 'badge', 'bottom-nav', 'breadcrumb',
  'button', 'calendar', 'card', 'chart', 'checkbox', 'combobox',
  'command-palette', 'container', 'date-picker', 'dropdown-menu', 'eyebrow',
  'heading', 'input',
  'footer', 'layout', 'media', 'modal', 'nav', 'navbar', 'offcanvas', 'pagination', 'progress',
  'radio', 'rating', 'section', 'select', 'separator', 'sheet', 'sidebar', 'skeleton', 'split', 'grid', 'stack',
  'slider', 'stepper', 'switch', 'table', 'tabs', 'text', 'textarea',
  'theme-switcher', 'toast', 'toggle-group', 'token-select', 'tooltip',
  'tree',
] as const;

function text(node: CompositionNode, key: string): string | undefined {
  const value = node.props?.[key];
  return typeof value === 'string' && value ? value : undefined;
}

function num(node: CompositionNode, key: string): number | undefined {
  const value = node.props?.[key];
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

function bool(node: CompositionNode, key: string): boolean | undefined {
  const value = node.props?.[key];
  return typeof value === 'boolean' ? value : undefined;
}

function slashLabels(value: string | undefined): string[] {
  return (value ?? '').split('/').map((s) => s.trim()).filter(Boolean);
}

/** Plan options/items spelling ("ko:한국어, ja:일본어"); [] when absent. */
function planOptions(node: CompositionNode, key = 'options') {
  const parsed = parsePlanOptions(node.props?.[key], key, undefined, {
    allowHref: node.component === 'bottom-nav' || node.component === 'dropdown-menu' || node.component === 'stepper',
  });
  return parsed.options ?? [];
}

/** CommandPalette is a controlled overlay; the preview owns its open
 * state behind a real trigger button so it never covers the page. */
function CommandPalettePreview({ node, label }: { node: CompositionNode; label?: string }) {
  const [open, setOpen] = useState(false);
  const items = planOptions(node, 'items').map((option) => ({
    id: option.value,
    label: option.label,
    disabled: option.disabled,
  }));
  return (
    <span>
      <Button variant="secondary" componentType="outline" size="sm" onClick={() => setOpen(true)}>
        {label ?? text(node, 'placeholder') ?? 'CommandPalette'}
      </Button>
      <CommandPalette
        items={items}
        open={open}
        onOpenChange={setOpen}
        placeholder={text(node, 'placeholder')}
        emptyText={text(node, 'emptyText')}
      />
    </span>
  );
}

function PlanNode({ node }: { node: CompositionNode }) {
  const children = (node.children ?? []).map((child, index) => (
    <PlanNode key={index} node={child} />
  ));
  const label = text(node, 'children');
  const hasChildren = (node.children ?? []).length > 0;

  switch (node.component) {
    case 'container':
      return (
        <Container size="full" gutters={false} center={false}>
          <div className="flex flex-col gap-3 min-w-0">{children}</div>
        </Container>
      );
    case 'layout':
      return (
        <Layout>
          <div className="flex flex-col gap-3 min-w-0">{children}</div>
        </Layout>
      );
    case 'section': {
      const surface = text(node, 'surface');
      const spacing = text(node, 'spacing');
      return (
        <Section
          surface={
            surface === 'primary' || surface === 'secondary' || surface === 'subtle' || surface === 'inverse'
              ? surface
              : undefined
          }
          bordered={node.props?.bordered === true}
          spacing={
            spacing === 'none' || spacing === 'sm' || spacing === 'md' || spacing === 'lg'
              ? spacing
              : undefined
          }
        >
          {children}
        </Section>
      );
    }
    case 'split': {
      const ratio = text(node, 'ratio');
      const gap = text(node, 'gap');
      const align = text(node, 'align');
      return (
        <Split
          ratio={
            ratio === '50-50' || ratio === '40-60' || ratio === '60-40' || ratio === '45-55'
              ? ratio
              : undefined
          }
          gap={
            gap === '1' || gap === '2' || gap === '3' || gap === '4' || gap === '6' || gap === '8' || gap === '12'
              ? gap
              : undefined
          }
          align={
            align === 'start' || align === 'center' || align === 'end' || align === 'stretch'
              ? align
              : undefined
          }
        >
          {children}
        </Split>
      );
    }
    case 'grid': {
      const cols = num(node, 'cols');
      const gap = text(node, 'gap');
      return (
        <Grid
          cols={
            cols === 1 || cols === 2 || cols === 3 || cols === 4 || cols === 6 || cols === 12
              ? cols
              : undefined
          }
          gap={
            gap === '1' || gap === '2' || gap === '3' || gap === '4' || gap === '6' || gap === '8' || gap === '12'
              ? gap
              : undefined
          }
        >
          {children}
        </Grid>
      );
    }
    case 'stack': {
      const direction = text(node, 'direction');
      const gap = text(node, 'gap');
      const align = text(node, 'align');
      const justify = text(node, 'justify');
      return (
        <Stack
          direction={direction === 'vertical' || direction === 'horizontal' ? direction : undefined}
          gap={
            gap === '1' || gap === '2' || gap === '3' || gap === '4' || gap === '6' || gap === '8' || gap === '12'
              ? gap
              : undefined
          }
          align={
            align === 'start' || align === 'center' || align === 'end' || align === 'stretch'
              ? align
              : undefined
          }
          justify={
            justify === 'start' || justify === 'center' || justify === 'end' || justify === 'between' || justify === 'around'
              ? justify
              : undefined
          }
          wrap={node.props?.wrap === true}
        >
          {children}
        </Stack>
      );
    }
    case 'card':
      return (
        <Card className="p-4">
          <div className="flex flex-col gap-3 min-w-0">{children}</div>
        </Card>
      );
    case 'badge':
      return (
        <span>
          <Badge variant={text(node, 'variant')}>{label}</Badge>
        </span>
      );
    case 'button':
      return (
        <span>
          <Button
            variant={text(node, 'variant') ?? 'primary'}
            componentType={text(node, 'componentType')}
            size={text(node, 'size') === 'sm' ? 'sm' : 'md'}
            disabled={bool(node, 'disabled')}
          >
            {label}
          </Button>
        </span>
      );
    case 'input':
      return (
        <Input
          label={text(node, 'label')}
          placeholder={text(node, 'placeholder')}
          type={text(node, 'inputType') ?? 'text'}
          required={bool(node, 'required')}
          disabled={bool(node, 'disabled')}
          helperText={text(node, 'helperText')}
          error={text(node, 'error')}
        />
      );
    case 'textarea':
      return (
        <Textarea
          label={text(node, 'label')}
          placeholder={text(node, 'placeholder')}
          rows={num(node, 'rows') ?? 4}
          required={bool(node, 'required')}
          disabled={bool(node, 'disabled')}
          helperText={text(node, 'helperText')}
          error={text(node, 'error')}
        />
      );
    case 'select':
      return (
        <Select
          label={text(node, 'label')}
          placeholder={text(node, 'placeholder')}
          options={planOptions(node)}
          required={bool(node, 'required')}
          disabled={bool(node, 'disabled')}
          helperText={text(node, 'helperText')}
          error={text(node, 'error')}
        />
      );
    case 'combobox':
      return (
        <Combobox
          label={text(node, 'label')}
          placeholder={text(node, 'placeholder')}
          options={planOptions(node)}
          required={bool(node, 'required')}
          disabled={bool(node, 'disabled')}
          helperText={text(node, 'helperText')}
          error={text(node, 'error')}
        />
      );
    case 'checkbox':
      return (
        <Checkbox
          label={text(node, 'label') ?? label}
          required={bool(node, 'required')}
          disabled={bool(node, 'disabled')}
          helperText={text(node, 'helperText')}
          error={text(node, 'error')}
        />
      );
    case 'switch':
      return (
        <Switch
          label={text(node, 'label') ?? label}
          required={bool(node, 'required')}
          disabled={bool(node, 'disabled')}
          helperText={text(node, 'helperText')}
          error={text(node, 'error')}
        />
      );
    case 'radio':
      return (
        <RadioGroup
          aria-label={text(node, 'aria-label') ?? label}
          options={planOptions(node)}
          required={bool(node, 'required')}
          disabled={bool(node, 'disabled')}
          helperText={text(node, 'helperText')}
          error={text(node, 'error')}
        />
      );
    case 'toggle-group':
      return (
        <ToggleGroup
          label={text(node, 'label') ?? label}
          options={planOptions(node)}
          required={bool(node, 'required')}
          disabled={bool(node, 'disabled')}
          helperText={text(node, 'helperText')}
          error={text(node, 'error')}
        />
      );
    case 'slider':
      return (
        <Slider
          label={text(node, 'label') ?? label}
          defaultValue={num(node, 'defaultValue') ?? 50}
          min={num(node, 'min')}
          max={num(node, 'max')}
          step={num(node, 'step')}
          disabled={bool(node, 'disabled')}
          helperText={text(node, 'helperText')}
          error={text(node, 'error')}
        />
      );
    case 'date-picker':
      return (
        <DatePicker
          label={text(node, 'label') ?? label}
          defaultValue={text(node, 'defaultValue')}
          min={text(node, 'min')}
          max={text(node, 'max')}
          required={bool(node, 'required')}
          disabled={bool(node, 'disabled')}
          helperText={text(node, 'helperText')}
          error={text(node, 'error')}
        />
      );
    case 'calendar': {
      const selected = text(node, 'selected');
      const parsed = selected ? new Date(`${selected}T00:00:00`) : undefined;
      return (
        <Calendar
          defaultSelected={parsed && !Number.isNaN(parsed.getTime()) ? parsed : undefined}
          aria-label={text(node, 'aria-label') ?? label}
        />
      );
    }
    case 'token-select': {
      const refs = node.tokenRefs ?? [];
      const options = (refs.length > 0 ? refs : ['--atom-color-primary', '--atom-bg-primary']).map(
        (id) => ({ id, name: id, value: `var(${id})` }),
      );
      return (
        <TokenSelect
          label={text(node, 'label') ?? label}
          placeholder={text(node, 'placeholder')}
          options={options}
          required={bool(node, 'required')}
          disabled={bool(node, 'disabled')}
          helperText={text(node, 'helperText')}
          error={text(node, 'error')}
        />
      );
    }
    case 'heading': {
      const as = text(node, 'as');
      const size = text(node, 'size');
      const align = text(node, 'align');
      const tone = text(node, 'tone');
      return (
        <Heading
          as={as === 'h1' || as === 'h2' || as === 'h3' || as === 'h4' ? as : undefined}
          size={
            size === 'display-lg' || size === 'display-md' || size === 'display-sm'
            || size === 'h1' || size === 'h2' || size === 'h3' || size === 'h4'
              ? size
              : undefined
          }
          align={align === 'center' || align === 'end' ? align : undefined}
          tone={tone === 'primary' || tone === 'secondary' || tone === 'muted' || tone === 'inverse' ? tone : undefined}
        >
          {label}
        </Heading>
      );
    }
    case 'text': {
      const size = text(node, 'size');
      const measure = text(node, 'measure');
      const align = text(node, 'align');
      const tone = text(node, 'tone');
      return (
        <Text
          as={text(node, 'as') === 'span' ? 'span' : undefined}
          size={size === 'lead' || size === 'body' || size === 'small' || size === 'caption' ? size : undefined}
          measure={measure === 'narrow' || measure === 'base' || measure === 'wide' ? measure : undefined}
          align={align === 'center' || align === 'end' ? align : undefined}
          tone={tone === 'primary' || tone === 'secondary' || tone === 'muted' || tone === 'inverse' ? tone : undefined}
        >
          {label}
        </Text>
      );
    }
    case 'eyebrow': {
      const align = text(node, 'align');
      const tone = text(node, 'tone');
      return (
        <Eyebrow
          as={text(node, 'as') === 'span' ? 'span' : undefined}
          align={align === 'center' || align === 'end' ? align : undefined}
          tone={tone === 'primary' || tone === 'secondary' || tone === 'muted' || tone === 'inverse' ? tone : undefined}
        >
          {label}
        </Eyebrow>
      );
    }
    case 'media': {
      const aspect = text(node, 'aspect');
      return (
        <Media
          src={text(node, 'src')}
          alt={text(node, 'alt')}
          caption={text(node, 'caption')}
          aspect={
            aspect === '16/9' || aspect === '4/3' || aspect === '1/1'
            || aspect === '21/9' || aspect === 'auto'
              ? aspect
              : undefined
          }
          bordered={node.props?.bordered === true}
        >
          {label}
        </Media>
      );
    }
    case 'footer': {
      const parsed = parsePlanFooterColumns(text(node, 'columns'));
      return (
        <Footer
          brand={text(node, 'brand')}
          description={text(node, 'description')}
          columns={parsed.columns ?? undefined}
          copyright={text(node, 'copyright')}
        />
      );
    }
    case 'separator':
      return <Separator label={text(node, 'label') ?? label} />;
    case 'avatar': {
      const presence = text(node, 'presence');
      return (
        <Avatar
          src={text(node, 'src')}
          fallback={text(node, 'fallback') ?? label}
          alt={text(node, 'alt')}
          status={
            presence === 'online' || presence === 'offline' || presence === 'busy'
              ? presence
              : undefined
          }
        />
      );
    }
    case 'alert':
      return (
        <Alert
          variant={text(node, 'variant') ?? 'info'}
          title={text(node, 'title')}
          description={text(node, 'description')}
        >
          {label}
        </Alert>
      );
    case 'toast': {
      const variant = text(node, 'variant');
      return (
        <Toast
          inline
          variant={
            variant === 'success' || variant === 'warning' || variant === 'danger'
              ? variant
              : 'info'
          }
          title={text(node, 'title') ?? label}
          description={text(node, 'description')}
        />
      );
    }
    case 'skeleton':
      return (
        <Skeleton
          circle={bool(node, 'circle')}
          width={text(node, 'width') ?? num(node, 'width')}
          height={text(node, 'height') ?? num(node, 'height')}
        />
      );
    case 'breadcrumb': {
      const items = planOptions(node, 'items');
      return (
        <Breadcrumb
          items={
            items.length > 0
              ? items.map((item) => ({ label: item.value, href: item.label === item.value ? undefined : item.label }))
              : slashLabels(label).map((item) => ({ label: item }))
          }
        />
      );
    }
    case 'tabs': {
      const labels = slashLabels(label);
      return (
        <Tabs defaultValue={labels[0]}>
          <TabsList>
            {labels.map((item) => (
              <TabsTrigger key={item} value={item}>
                {item}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      );
    }
    case 'nav': {
      const labels = slashLabels(label);
      return (
        <Nav variant="pills" size="sm" aria-label={text(node, 'aria-label')}>
          {hasChildren
            ? children
            : labels.map((item, index) => (
                <NavItem key={item}>
                  <NavLink asButton active={index === 0}>
                    {item}
                  </NavLink>
                </NavItem>
              ))}
        </Nav>
      );
    }
    case 'navbar': {
      const labels = slashLabels(label);
      return (
        <Navbar bordered>
          <NavbarBrand>{labels[0] ?? 'Navbar'}</NavbarBrand>
          <NavbarNav>
            {labels.slice(1).map((item, index) => (
              <NavbarLink key={item} href="#" active={index === 0}>
                {item}
              </NavbarLink>
            ))}
          </NavbarNav>
          {hasChildren ? <div className="flex items-center gap-2">{children}</div> : null}
        </Navbar>
      );
    }
    case 'sidebar': {
      const labels = slashLabels(label);
      return (
        <Sidebar
          collapsed={bool(node, 'collapsed')}
          aria-label={text(node, 'aria-label')}
          className="border border-(--border-subtle) rounded-(--radius-sm)"
        >
          <SidebarContent>
            {hasChildren ? (
              <div className="flex flex-col gap-3 p-3">{children}</div>
            ) : (
              <SidebarMenu>
                {labels.map((item, index) => (
                  <SidebarMenuItem key={item}>
                    <SidebarMenuButton active={index === 0}>{item}</SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            )}
          </SidebarContent>
        </Sidebar>
      );
    }
    case 'accordion': {
      const items = planOptions(node, 'items').map((option) => ({
        id: option.value,
        title: option.value,
        content: option.label,
        disabled: option.disabled,
      }));
      return (
        <Accordion
          items={items.length > 0 ? items : [{ id: 'item', title: label ?? 'Accordion', content: label }]}
          type={text(node, 'mode') === 'multiple' ? 'multiple' : 'single'}
          emptyText={text(node, 'emptyText')}
        />
      );
    }
    case 'dropdown-menu':
      return (
        <DropdownMenu
          trigger={text(node, 'trigger') ?? label ?? 'DropdownMenu'}
          items={planOptions(node, 'items').map((option) => ({
            id: option.value,
            label: option.label,
            disabled: option.disabled,
            href: option.href,
          }))}
          emptyText={text(node, 'emptyText')}
        />
      );
    case 'command-palette':
      return <CommandPalettePreview node={node} label={label} />;
    case 'tree': {
      const parsed = parsePlanTreeData(node.props?.data);
      return (
        <Tree
          data={parsed.nodes ?? slashLabels(label).map((item) => ({ id: item, label: item }))}
          selectedId={text(node, 'selectedId')}
          emptyText={text(node, 'emptyText')}
        />
      );
    }
    case 'chart': {
      const parsed = parsePlanChartData(node.props?.data);
      const chartType = text(node, 'chartType');
      return (
        <Chart
          data={parsed.points ?? []}
          type={chartType === 'bar' || chartType === 'area' ? chartType : 'line'}
          height={num(node, 'height')}
          emptyText={text(node, 'emptyText')}
          aria-label={text(node, 'aria-label') ?? label}
        />
      );
    }
    case 'table': {
      const parsed = parsePlanTable(node.props?.columns, node.props?.rows);
      const table = parsed.table ?? { columns: null, rows: null };
      return (
        <Table
          striped={bool(node, 'striped')}
          hoverable={bool(node, 'hoverable')}
          regionLabel={text(node, 'regionLabel') ?? label}
        >
          {text(node, 'caption') ? <TableCaption>{text(node, 'caption')}</TableCaption> : null}
          {table.columns ? (
            <TableHeader>
              <TableRow>
                {table.columns.map((column) => (
                  <TableHead
                    key={column.label}
                    sortable={column.sortable}
                    sortDirection={column.sortDirection ?? undefined}
                  >
                    {column.label}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
          ) : null}
          <TableBody>
            {table.rows && table.rows.length > 0 ? (
              table.rows.map((row, rowIndex) => (
                <TableRow key={rowIndex}>
                  {row.map((cell, cellIndex) => (
                    <TableCell key={cellIndex}>{cell}</TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={table.columns?.length ?? 1}>
                  {text(node, 'emptyText') ?? label}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      );
    }
    case 'progress':
      return (
        <Progress
          value={num(node, 'value') ?? 60}
          max={num(node, 'max')}
          indeterminate={bool(node, 'indeterminate')}
          variant={text(node, 'variant') === 'success' ? 'success' : 'primary'}
          aria-label={label ?? 'progress'}
        />
      );
    case 'pagination': {
      const pages = (label ?? '').split(/\s+/).filter(Boolean).length;
      return (
        <Pagination
          totalPages={num(node, 'totalPages') ?? Math.max(pages, 1)}
          defaultPage={num(node, 'currentPage') ?? 1}
        />
      );
    }
    case 'stepper': {
      const itemSteps = planOptions(node, 'items');
      const steps = itemSteps.length > 0
        ? itemSteps.map((option) => ({ label: option.label, href: option.href, disabled: option.disabled }))
        : slashLabels(label);
      return (
        <Stepper
          steps={steps}
          current={num(node, 'current') ?? Math.min(1, steps.length)}
        />
      );
    }
    case 'rating':
      return (
        <Rating
          label={text(node, 'label') ?? label}
          defaultValue={num(node, 'defaultValue') ?? 4}
          max={num(node, 'max')}
          required={bool(node, 'required')}
          disabled={bool(node, 'disabled')}
          helperText={text(node, 'helperText')}
          error={text(node, 'error')}
        />
      );
    case 'bottom-nav': {
      const items = planOptions(node, 'items');
      const navItems =
        items.length > 0
          ? items.map((option) => ({ id: option.value, label: option.label, disabled: option.disabled, href: option.href }))
          : slashLabels(label).map((item, index) => ({ id: String(index), label: item }));
      return (
        // BottomNav is a fixed bottom bar; the transformed wrapper anchors
        // it to this preview box instead of covering the viewport.
        <div
          className="relative h-16 overflow-hidden border border-(--border-subtle) rounded-(--radius-sm) bg-(--bg-primary)"
          style={{ transform: 'translateZ(0)' }}
        >
          <BottomNav items={navItems} />
        </div>
      );
    }
    case 'sheet':
      return (
        <Sheet trigger={text(node, 'trigger') ?? label ?? 'Sheet'} title={text(node, 'title')}>
          <div className="flex flex-col gap-3 p-4">{children}</div>
        </Sheet>
      );
    case 'modal':
      return (
        <Modal trigger={text(node, 'trigger') ?? label ?? 'Modal'} title={text(node, 'title')}>
          <div className="flex flex-col gap-3">{children}</div>
        </Modal>
      );
    case 'offcanvas':
      return (
        <Offcanvas
          trigger={text(node, 'trigger') ?? label ?? 'Offcanvas'}
          title={text(node, 'title')}
          description={text(node, 'description')}
        >
          <div className="flex flex-col gap-3">{children}</div>
        </Offcanvas>
      );
    case 'tooltip':
      return (
        <Tooltip content={text(node, 'content') ?? label ?? 'Tooltip'}>
          <Button variant="secondary" componentType="outline" size="sm">
            {label ?? 'Tooltip'}
          </Button>
        </Tooltip>
      );
    case 'theme-switcher':
      return (
        <ThemeSwitcher
          variant="pills"
          size="sm"
          label={text(node, 'label') ?? label}
          persistKey={false}
        />
      );
    default:
      return (
        <div className="border border-dashed border-(--border-subtle) rounded-(--radius-sm) p-3">
          <p className="font-mono text-xs text-(--text-secondary) mb-2">{node.component}</p>
          {label ? <p className="text-sm text-(--text-primary)">{label}</p> : null}
          <div className="flex flex-col gap-3">{children}</div>
        </div>
      );
  }
}

export function PlanPreview({ root }: { root: CompositionNode }) {
  return (
    <div className="border border-(--border-subtle) rounded-(--radius) bg-(--bg-secondary) p-4 overflow-x-auto">
      <PlanNode node={root} />
    </div>
  );
}
