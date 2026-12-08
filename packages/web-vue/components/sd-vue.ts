import type { App, Plugin } from 'vue';

import type { SDOptions } from './_utils/types';

import { useFormItem } from './_hooks/use-form-item';
import Affix from './affix';
import Alert from './alert';
import Anchor, { AnchorLink } from './anchor';
import AutoComplete from './auto-complete';
import Avatar, { AvatarGroup } from './avatar';
import BackTop from './back-top';
import Badge from './badge';
import BasicCrudTable from './basic-crud-table';
import BloomMenu from './bloom-menu';
import BorderBeam from './border-beam';
import Breadcrumb, { BreadcrumbItem } from './breadcrumb';
import Button, { ButtonGroup } from './button';
import Calendar from './calendar';
import Card, { CardMeta, CardGrid } from './card';
import Carousel, { CarouselItem } from './carousel';
import Cascader, { CascaderPanel } from './cascader';
import Checkbox, { CheckboxGroup } from './checkbox';
import LineClamp, { InlineClamp, RichLineClamp, WrapClamp } from './clamp';
import Collapse, { CollapseItem } from './collapse';
import ColorPicker from './color-picker';
import Comment from './comment';
import ConfigProvider from './config-provider';
import Copy from './copy';
import Cropper from './cropper';
import DatePicker, {
  WeekPicker,
  MonthPicker,
  YearPicker,
  QuarterPicker,
  RangePicker,
} from './date-picker';
import Descriptions, { DescriptionsItem } from './descriptions';
import Divider from './divider';
import Drawer from './drawer';
import Dropdown, { Doption, Dgroup, Dsubmenu, DropdownButton } from './dropdown';
import Ellipsis, { PerformantEllipsis } from './ellipsis';
import Empty from './empty';
import FilePreviewer from './file-previewer';
import Form, { FormItem } from './form';
import Grid, { Row, Col, GridItem } from './grid';
import Icon from './icon-component';
import Image, { ImagePreview, ImagePreviewAction, ImagePreviewGroup } from './image';
import Input, { InputGroup, InputSearch, InputPassword } from './input';
import InputMask from './input-mask';
import InputNumber from './input-number';
import InputTag from './input-tag';
import JsonForm from './json-form';
import KvList from './kv-list';
import Layout, { LayoutHeader, LayoutContent, LayoutFooter, LayoutSider } from './layout';
import Link from './link';
import LiquidGlassLogo from './liquid-glass-logo';
import List, { ListItem, ListItemMeta } from './list';
import { addI18nMessages, useLocale, getLocale } from './locale';
import MarkdownRender from './markdown-render';
import Mention from './mention';
import Menu, { MenuItem, MenuItemGroup, SubMenu } from './menu';
import Message from './message';
import Modal from './modal';
import ModelSelector from './model-selector';
import Notification from './notification';
import NumberFlow, { NumberFlowGroup } from './number-flow';
import PageHeader from './page-header';
import Pagination from './pagination';
import PanelGroup, { Panel, PanelSeparator } from './panel-group';
import Popconfirm from './popconfirm';
import Popover from './popover';
import Progress from './progress';
import QrCode from './qr-code';
import Radio, { RadioGroup } from './radio';
import Rate from './rate';
import RegexVis from './regex-vis';
import RelativeTime from './relative-time';
import Result from './result';
import RichTextEditor from './rich-text-editor';
import Scrollbar from './scrollbar';
import Secret from './secret';
import Select from './select';
import SelectableCard from './selectable-card';
import Sender, { SenderHeader, SenderSwitch } from './sender';
import Skeleton, { SkeletonLine, SkeletonShape } from './skeleton';
import SkeletonReveal from './skeleton-reveal';
import Slider from './slider';
import Space from './space';
import Spin from './spin';
import Statistic, { Countdown } from './statistic';
import Steps, { Step } from './steps';
import Switch from './switch';
import Table, { Thead, Td, Th, Tr, Tbody, TableColumn } from './table';
import TableV2 from './table-v2';
import Tabs, { TabPane } from './tabs';
import Tag from './tag';
import TagGroup from './tag-group';
import Textarea from './textarea';
import ThemeProvider from './theme-provider';
import ThinkingOrb from './thinking-orb';
import TimePicker from './time-picker';
import Timeline, { TimelineItem } from './timeline';
import Toolbar from './toolbar';
import Tooltip from './tooltip';
import Tour from './tour';
import Transfer from './transfer';
import Tree from './tree';
import TreeSelect from './tree-select';
import Trigger from './trigger';
import Typography, { TypographyParagraph, TypographyTitle, TypographyText } from './typography';
import Upload from './upload';
import VerificationCode from './verification-code';
import VoiceGlow from './voice-glow';
import Watermark from './watermark';

const components: Record<string, Plugin> = {
  Button,
  Link,
  MarkdownRender,
  Typography,
  Divider,
  Grid,
  Layout,
  Space,
  Avatar,
  Badge,
  BasicCrudTable,
  Calendar,
  Card,
  SelectableCard,
  Carousel,
  Collapse,
  Comment,
  ColorPicker,
  Descriptions,
  Copy,
  Cropper,
  RelativeTime,
  Empty,
  FilePreviewer,
  Image,
  Scrollbar,
  List,
  Popover,
  Statistic,
  Table,
  TableV2,
  Tabs,
  Tag,
  TagGroup,
  Timeline,
  Toolbar,
  Tooltip,
  Tour,
  AutoComplete,
  Cascader,
  Checkbox,
  LineClamp,
  InlineClamp,
  RichLineClamp,
  WrapClamp,
  DatePicker,
  Form,
  JsonForm,
  KvList,
  Input,
  InputMask,
  InputNumber,
  InputTag,
  Mention,
  Radio,
  Rate,
  RegexVis,
  RichTextEditor,
  Select,
  Sender,
  VoiceGlow,
  Secret,
  Slider,
  Switch,
  Textarea,
  TimePicker,
  Transfer,
  Tree,
  Upload,
  TreeSelect,
  Alert,
  Drawer,
  Message,
  Modal,
  ModelSelector,
  Notification,
  NumberFlow,
  Popconfirm,
  Progress,
  QrCode,
  Result,
  Spin,
  ThinkingOrb,
  Skeleton,
  Breadcrumb,
  Dropdown,
  Ellipsis,
  PerformantEllipsis,
  Menu,
  PageHeader,
  Pagination,
  Steps,
  Affix,
  Anchor,
  BackTop,
  BorderBeam,
  SkeletonReveal,
  LiquidGlassLogo,
  BloomMenu,
  ConfigProvider,
  ThemeProvider,
  PanelGroup,
  Panel,
  PanelSeparator,
  Trigger,
  Icon,
  Watermark,
  VerificationCode,
};

const install = (app: App, options?: SDOptions) => {
  for (const key of Object.keys(components)) {
    app.use(components[key], options);
  }
};

const SDVue: Record<string, unknown> & {
  install: typeof install;
  addI18nMessages: typeof addI18nMessages;
  useLocale: typeof useLocale;
  getLocale: typeof getLocale;
  useFormItem: typeof useFormItem;
} = {
  ...components,
  // Historical reason
  Alter: Alert,
  AnchorLink,
  AvatarGroup,
  BreadcrumbItem,
  ButtonGroup,
  Calendar,
  CardMeta,
  CardGrid,
  CarouselItem,
  CascaderPanel,
  CheckboxGroup,
  CollapseItem,
  DescriptionsItem,
  WeekPicker,
  MonthPicker,
  YearPicker,
  QuarterPicker,
  RangePicker,
  Doption,
  Dgroup,
  Dsubmenu,
  DropdownButton,
  PerformantEllipsis,
  FormItem,
  JsonForm,
  Row,
  Col,
  GridItem,
  ImagePreview,
  ImagePreviewAction,
  ImagePreviewGroup,
  InputGroup,
  InputSearch,
  InputPassword,
  LayoutHeader,
  LayoutContent,
  LayoutFooter,
  LayoutSider,
  ListItem,
  ListItemMeta,
  MenuItem,
  MenuItemGroup,
  SubMenu,
  RadioGroup,
  SenderHeader,
  SenderSwitch,
  SkeletonLine,
  SkeletonShape,
  Countdown,
  NumberFlowGroup,
  Step,
  Thead,
  Td,
  Th,
  Tr,
  Tbody,
  TableColumn,
  TabPane,
  TimelineItem,
  TypographyParagraph,
  TypographyTitle,
  TypographyText,
  Tour,
  install,
  addI18nMessages,
  useLocale,
  getLocale,
  useFormItem,
};

export default SDVue;
